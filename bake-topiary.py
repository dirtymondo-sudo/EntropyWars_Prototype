#!/usr/bin/env python3
# bake-topiary.py — THE TOPIARY'S BONES (2026-12-03, thread "Build the Topiary unit"; mondo approved the plan 12-02 and 12-03: the
# hedge knight rests (its square base cut off), the lion / swan / elephant shapes as drawn, the wild hedge man is Overgrown, the rose
# stays, no gender). Repo-only, numpy only, no Blender.
#   python3 -I bake-topiary.py <form> <meshy.glb> <out.glb>        form = lion | swan | elephant
# The knight and the Overgrown stand like a person: Meshy's own auto-rig (API /openapi/v1/rigging) + the shared clip library.
# Meshy made each shape as ONE still model (image-to-3D of the concept, project files topiary/models/). Meshy will not rig a
# four-legged body or a bird, so this tool does it the way bake-hydra.py rigs the Pit Hydra:
#   1. stands the model on the floor (y 0), front +Z, in metres (each form's height below);
#   2. hangs it on a small skeleton of its own (F below: the lion's spine, head, tail and four three-bone legs; the swan's body,
#      S-neck, head and two-bone wings (the soft wings' idea: the wing is part of the body); the elephant's spine, head, trunk, ears
#      and pillar legs). Each vertex takes the nearest bones (a
#      capsule round each bone, masks keep a leg to its own side and below the body), smoothed three times over the welded mesh so
#      the joins bend instead of tearing, top four kept;
#   3. writes the clips into the file, keyed on those bones (a pose is a function of u, 0 … 1, sampled at 30 fps): every form has
#      Idle, Walk, Attack, Cast, Hit, Death; each shape adds its own move (Pounce, Glide, Throw);
#   4. keeps Meshy's colour picture byte for byte (the normal and metal sheets are left out: matte, PS1, like the Hydra).
# The game side: sprites.js RACE_MODELS_3D 'topiary' (the knight is the def, the shapes its overrideForms) + three-renderer.js THE TOPIARY
# (procRig 'topiaryBody' plays the file's clips by slot). Notes: docs/notes/champions-combat.md "THE TOPIARY", models-assets.md "THE
# TOPIARY'S BONES".
import json, struct, sys, math
import numpy as np

FORM, SRC, OUT = sys.argv[1], sys.argv[2], sys.argv[3]


def load(f):
    b = open(f, 'rb').read(); jl = struct.unpack('<I', b[12:16])[0]; J = json.loads(b[20:20 + jl]); BIN = b[20 + jl + 8:]

    def acc(i):
        a = J['accessors'][i]; bv = J['bufferViews'][a['bufferView']]; n = {'VEC3': 3, 'VEC2': 2, 'SCALAR': 1, 'VEC4': 4}[a['type']]
        dt = {5126: '<f4', 5125: '<u4', 5123: '<u2'}[a['componentType']]
        return np.frombuffer(BIN, dt, a['count'] * n, bv.get('byteOffset', 0) + a.get('byteOffset', 0)).reshape(-1, n).copy()
    p = J['meshes'][0]['primitives'][0]
    mat = J['materials'][p.get('material', 0)]
    ti = mat['pbrMetallicRoughness']['baseColorTexture']['index']
    im = J['images'][J['textures'][ti]['source']]; ibv = J['bufferViews'][im['bufferView']]
    return dict(P=acc(p['attributes']['POSITION']).astype(np.float64), N=acc(p['attributes']['NORMAL']).astype(np.float64),
                UV=acc(p['attributes']['TEXCOORD_0']).astype(np.float32), I=acc(p['indices']).reshape(-1).astype(np.uint32),
                IMG=BIN[ibv.get('byteOffset', 0): ibv.get('byteOffset', 0) + ibv['byteLength']], mime=im.get('mimeType', 'image/jpeg'))


def seg_dist(P, a, b):
    a = np.asarray(a, float); b = np.asarray(b, float); ab = b - a; t = np.clip(((P - a) @ ab) / max(1e-9, ab @ ab), 0, 1)
    return np.linalg.norm(P - (a + t[:, None] * ab), axis=1)


def sm(x, a, b):
    t = np.clip((np.asarray(x, float) - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)


def bump(u, a, m, b): return float(sm(u, a, m) * (1 - sm(u, m, b)))


TAU = math.pi * 2

# ─── THE FORMS ─────────────────────────────────────────────────────────────────────────────────────────────────────────────────
# Each bone: (name, parent, head, tail, mask) in the RAW Meshy frame (front +Z, up +Y, about 1.9 across), mask(P) -> 0 … 1 per
# vertex (None = everywhere). The root (ewTpRoot, on the floor) is in every rig and moves the whole body (the bob, the leap).
# `H` = the form's height in metres. Clips: name -> (seconds, pose(u) -> {bone: (rx, ry, rz)} + 'T': root offset (metres)).
# Rest turns are none, so a bone's own axes are the world's: +rx tips a bone that points up FORWARD and swings a leg that hangs
# down BACK; +ry turns to the unit's left; +rz rolls to its right (an up bone leans toward -X).


def side(P, s, m=0.03): return (P[:, 0] * s > m).astype(float)


F = {}

# THE LION: crouched mid-stride, the round shaggy mane, roaring; front legs at z ~0.5, hind at z ~-0.25, the tail out behind.
def leg_mask(sx, z0, z1, ytop):
    return lambda P: side(P, sx, 0.04) * sm(P[:, 2], z0 - 0.06, z0) * (1 - sm(P[:, 2], z1, z1 + 0.06)) * (1 - sm(P[:, 1], ytop - 0.06, ytop + 0.04))


F['lion'] = dict(H=1.35, bones=[
    ('ewTpHips', 'ewTpRoot', [0, -0.02, -0.22], [0, 0.02, 0.05], None),
    ('ewTpChest', 'ewTpHips', [0, 0.02, 0.05], [0, 0.08, 0.32], None),
    ('ewTpHead', 'ewTpChest', [0, 0.1, 0.4], [0, 0.12, 0.92], lambda P: sm(P[:, 2], 0.25, 0.38) * sm(P[:, 1], -0.32, -0.2)),
    ('ewTpTail0', 'ewTpHips', [0, -0.04, -0.4], [0, -0.2, -0.62], lambda P: 1 - sm(P[:, 2], -0.42, -0.36)),
    ('ewTpTail1', 'ewTpTail0', [0, -0.2, -0.62], [0, -0.24, -0.8], lambda P: 1 - sm(P[:, 2], -0.64, -0.58)),
    ('ewTpTail2', 'ewTpTail1', [0, -0.24, -0.8], [0, -0.2, -0.96], lambda P: 1 - sm(P[:, 2], -0.82, -0.76)),
] + [b for s, k in ((1, 'L'), (-1, 'R')) for b in (
    ('ewTpLegF%s0' % k, 'ewTpChest', [0.17 * s, -0.02, 0.3], [0.17 * s, -0.24, 0.42], leg_mask(s, 0.22, 0.72, -0.05)),
    ('ewTpLegF%s1' % k, 'ewTpLegF%s0' % k, [0.17 * s, -0.24, 0.42], [0.17 * s, -0.42, 0.5], leg_mask(s, 0.3, 0.72, -0.28)),
    ('ewTpLegF%s2' % k, 'ewTpLegF%s1' % k, [0.17 * s, -0.42, 0.5], [0.17 * s, -0.47, 0.62], leg_mask(s, 0.34, 0.72, -0.42)),
    ('ewTpLegB%s0' % k, 'ewTpHips', [0.16 * s, -0.02, -0.2], [0.17 * s, -0.2, -0.14], leg_mask(s, -0.42, -0.02, -0.02)),
    ('ewTpLegB%s1' % k, 'ewTpLegB%s0' % k, [0.17 * s, -0.2, -0.14], [0.17 * s, -0.36, -0.3], leg_mask(s, -0.42, -0.02, -0.22)),
    ('ewTpLegB%s2' % k, 'ewTpLegB%s1' % k, [0.17 * s, -0.36, -0.3], [0.17 * s, -0.47, -0.22], leg_mask(s, -0.42, -0.02, -0.36)),
)])


def quad_gait(u, amp, lift, legs=('F', 'B'), knees=(1, 1)):
    """a walk: diagonal pairs (front left with back right) swing together; the lower leg folds as the leg comes forward"""
    out = {}
    for k, ph in (('FL', 0.0), ('BR', 0.0), ('FR', 0.5), ('BL', 0.5)):
        a = (u + ph) * TAU
        sw = math.sin(a)   # > 0 = the leg is back
        fold = max(0.0, -math.cos(a)) * lift   # folds while it travels forward
        if k[0] == 'F':
            out['ewTpLeg%s0' % k] = [amp * sw, 0, 0]; out['ewTpLeg%s1' % k] = [-fold * 0.8 * knees[0], 0, 0]; out['ewTpLeg%s2' % k] = [fold * 0.6, 0, 0]
        else:
            out['ewTpLeg%s0' % k] = [amp * sw, 0, 0]; out['ewTpLeg%s1' % k] = [fold * 0.9 * knees[1], 0, 0]; out['ewTpLeg%s2' % k] = [-fold * 0.5, 0, 0]
    return out


def lion_clips():
    def idle(u):
        s = math.sin(u * TAU)
        p = {'ewTpChest': [0.02 * s, 0, 0], 'ewTpHead': [-0.03 * s, 0.06 * math.sin(u * TAU * 0.5 * 2), 0],
             'ewTpTail0': [0.1 * s, 0.25 * math.sin(u * TAU), 0], 'ewTpTail1': [0, 0.3 * math.sin(u * TAU - 0.8), 0], 'ewTpTail2': [0, 0.4 * math.sin(u * TAU - 1.6), 0]}
        p['T'] = [0, 0.01 * s, 0]; return p

    def walk(u):
        p = quad_gait(u, 0.32, 0.7)
        p['ewTpHips'] = [0, 0.05 * math.sin(u * TAU), 0.03 * math.sin(u * TAU)]; p['ewTpChest'] = [0, -0.05 * math.sin(u * TAU), 0]
        p['ewTpHead'] = [0.04 * math.sin(u * TAU * 2), 0.05 * math.sin(u * TAU), 0]
        p['ewTpTail0'] = [0, 0.2 * math.sin(u * TAU), 0]; p['ewTpTail1'] = [0, 0.25 * math.sin(u * TAU - 1), 0]; p['ewTpTail2'] = [0, 0.3 * math.sin(u * TAU - 2), 0]
        p['T'] = [0, 0.025 * abs(math.sin(u * TAU * 2)), 0]; return p

    def run(u):   # the bound: front pair and back pair together, the spine flexing
        out = {}; a = u * TAU
        for k, ph in (('FL', 0.0), ('FR', 0.08), ('BL', 0.5), ('BR', 0.58)):
            sw = math.sin(a + ph * TAU); fold = max(0.0, -math.cos(a + ph * TAU))
            out['ewTpLeg%s0' % k] = [0.55 * sw, 0, 0]; out['ewTpLeg%s1' % k] = [(-0.9 if k[0] == 'F' else 0.9) * fold, 0, 0]
        out['ewTpHips'] = [0.12 * math.sin(a), 0, 0]; out['ewTpChest'] = [-0.15 * math.sin(a), 0, 0]; out['ewTpHead'] = [0.1 * math.sin(a), 0, 0]
        out['ewTpTail0'] = [-0.3, 0, 0]; out['ewTpTail1'] = [0.2 * math.sin(a), 0, 0]
        out['T'] = [0, 0.08 * abs(math.sin(a)), 0]; return out

    def pounce(u):   # Lion Clip: crouches low, springs up and forward, every leg stretched, lands claws first
        c = bump(u, 0.0, 0.25, 0.38); f = bump(u, 0.3, 0.5, 0.78); l = bump(u, 0.7, 0.82, 1.0)
        out = {'ewTpHips': [0.15 * c - 0.25 * f, 0, 0], 'ewTpChest': [-0.1 * c - 0.15 * f, 0, 0], 'ewTpHead': [-0.25 * f + 0.15 * l, 0, 0],
               'ewTpTail0': [-0.5 * f, 0, 0], 'ewTpTail1': [-0.2 * f, 0, 0]}
        for k in ('FL', 'FR'):
            out['ewTpLeg%s0' % k] = [0.2 * c - 1.0 * f + 0.2 * l, 0, 0]; out['ewTpLeg%s1' % k] = [-0.5 * c + 0.2 * f, 0, 0]; out['ewTpLeg%s2' % k] = [-0.4 * f, 0, 0]
        for k in ('BL', 'BR'):
            out['ewTpLeg%s0' % k] = [-0.3 * c + 0.9 * f, 0, 0]; out['ewTpLeg%s1' % k] = [0.6 * c - 0.3 * f, 0, 0]; out['ewTpLeg%s2' % k] = [-0.3 * c + 0.4 * f, 0, 0]
        out['T'] = [0, -0.12 * c + 0.55 * f - 0.08 * l, 0.25 * f]; return out

    def attack(u):   # Hedge Slap as a lion: rears a little and swipes with the right paw
        w = bump(u, 0.0, 0.3, 0.45); f = bump(u, 0.32, 0.5, 1.0)
        return {'ewTpChest': [-0.12 * w + 0.08 * f, 0.15 * w - 0.1 * f, 0], 'ewTpHead': [0.1 * f, -0.15 * w, 0],
                'ewTpLegFR0': [-0.9 * w - 0.4 * f + 0.4 * f, 0, 0.3 * w - 0.25 * f], 'ewTpLegFR1': [-0.4 * w, 0, 0], 'ewTpLegFR2': [-0.3 * w + 0.3 * f, 0, 0],
                'ewTpLegFL0': [0.1 * w, 0, 0], 'T': [0, 0.06 * w, 0.08 * f]}

    def roar(u):   # a cast as a lion: head back and roar
        k = bump(u, 0.0, 0.3, 1.0); s = math.sin(u * TAU * 8) * k
        return {'ewTpChest': [-0.1 * k, 0, 0], 'ewTpHead': [-0.3 * k + 0.02 * s, 0, 0.02 * s], 'ewTpTail0': [-0.3 * k, 0.2 * s, 0], 'T': [0, 0.04 * k, -0.05 * k]}

    def hit(u):
        k = bump(u, 0.0, 0.15, 1.0)
        return {'ewTpChest': [-0.08 * k, 0, 0.08 * k], 'ewTpHead': [-0.2 * k, 0.15 * k, 0], 'T': [0, 0, -0.1 * k]}

    def death(u):   # it rolls onto its side, the legs folding
        k = float(sm(u, 0.05, 0.65)); b = bump(u, 0.0, 0.25, 0.6)
        out = {'ewTpHips': [0, 0, -1.4 * k], 'ewTpHead': [0.2 * k, 0, 0.3 * k], 'ewTpTail0': [0.3 * k, 0, 0]}
        for kk in ('FL', 'FR', 'BL', 'BR'): out['ewTpLeg%s1' % kk] = [(0.6 if kk[0] == 'B' else -0.6) * b, 0, 0]
        out['T'] = [-0.3 * k, -0.08 * k + 0.08 * b, 0]; return out
    return {'Idle': (2.4, idle), 'Walk': (0.9, walk), 'Run': (0.55, run), 'Pounce': (1.2, pounce), 'Attack': (0.85, attack), 'Cast': (1.2, roar),
            'Hit': (0.5, hit), 'Death': (1.5, death)}


# THE SWAN: the S-curved neck, the head over at the top, the wings of clipped planes up and back, a short tail; it floats.
def wing_mask(s, inner):
    return lambda P: side(P, s, inner) * sm(P[:, 1], -0.3, -0.12) * (1 - sm(P[:, 2], 0.2, 0.32))


F['swan'] = dict(H=1.9, bones=[
    ('ewTpBody', 'ewTpRoot', [0, -0.55, -0.15], [0, -0.35, 0.3], None),
    ('ewTpTail', 'ewTpBody', [0, -0.45, -0.55], [0, -0.38, -0.9], lambda P: 1 - sm(P[:, 2], -0.6, -0.5)),
    ('ewTpNeck0', 'ewTpBody', [0, -0.25, 0.52], [0, 0.15, 0.58], lambda P: sm(P[:, 2], 0.28, 0.4) * sm(P[:, 1], -0.35, -0.2)),
    ('ewTpNeck1', 'ewTpNeck0', [0, 0.15, 0.58], [0, 0.48, 0.4], lambda P: sm(P[:, 1], 0.05, 0.18) * sm(P[:, 2], 0.15, 0.25)),
    ('ewTpHead', 'ewTpNeck1', [0, 0.55, 0.42], [0, 0.6, 0.9], lambda P: sm(P[:, 1], 0.5, 0.6) * sm(P[:, 2], 0.2, 0.3)),
] + [b for s, k in ((1, 'L'), (-1, 'R')) for b in (
    ('ewTpWing%s0' % k, 'ewTpBody', [0.3 * s, -0.15, -0.02], [0.58 * s, 0.3, -0.3], wing_mask(s, 0.24)),
    ('ewTpWing%s1' % k, 'ewTpWing%s0' % k, [0.58 * s, 0.3, -0.3], [0.82 * s, 0.9, -0.6], lambda P, s=s: side(P, s, 0.46) * sm(P[:, 1], 0.15, 0.3) * (1 - sm(P[:, 2], 0.2, 0.32))),
)])


def swan_clips():
    def wings(o):   # o > 0 = the wings beat down / spread out (each turns about its own fore-aft line), < 0 = fold in over the back
        return {'ewTpWingL0': [0, 0, -o * 0.55], 'ewTpWingL1': [0, 0, -o * 0.4], 'ewTpWingR0': [0, 0, o * 0.55], 'ewTpWingR1': [0, 0, o * 0.4]}

    def idle(u):   # floating: a slow bob and a preen of the neck
        s = math.sin(u * TAU)
        p = wings(0.06 * math.sin(u * TAU + 1)); p.update({'ewTpBody': [0.03 * s, 0, 0.02 * math.sin(u * TAU * 0.5 * 2 + 1)], 'ewTpNeck0': [-0.03 * s, 0.04 * math.sin(u * TAU), 0],
                                                          'ewTpNeck1': [0.04 * s, 0.05 * math.sin(u * TAU - 0.5), 0], 'ewTpHead': [0.05 * math.sin(u * TAU - 1), 0.08 * math.sin(u * TAU - 1), 0],
                                                          'ewTpTail': [0, 0.1 * math.sin(u * TAU * 2), 0]})
        p['T'] = [0, 0.04 + 0.03 * s, 0]; return p

    def walk(u):   # it glides: wings half open and beating slowly, the neck stretched forward
        b = math.sin(u * TAU)
        p = wings(0.35 + 0.35 * b); p.update({'ewTpBody': [0.06, 0, 0.04 * math.sin(u * TAU)], 'ewTpNeck0': [0.12, 0, 0], 'ewTpNeck1': [0.1, 0, 0], 'ewTpHead': [0.06, 0, 0], 'ewTpTail': [-0.1, 0, 0]})
        p['T'] = [0, 0.18 + 0.06 * b, 0]; return p

    def glide(u):   # Swan Clip: lifts off on two big beats, sweeps forward, lands with the wings flung wide (the shove)
        up = bump(u, 0.0, 0.35, 0.85); beat = math.sin(u * TAU * 2.5) * float(1 - sm(u, 0.6, 0.75)); land = bump(u, 0.62, 0.8, 1.0)
        p = wings(0.4 * up + 0.6 * beat + 1.0 * land); p.update({'ewTpBody': [0.15 * up - 0.12 * land, 0, 0], 'ewTpNeck0': [0.25 * up - 0.15 * land, 0, 0], 'ewTpNeck1': [0.2 * up, 0, 0],
                                                                 'ewTpHead': [0.1 * up - 0.2 * land, 0, 0], 'ewTpTail': [-0.2 * up, 0, 0]})
        p['T'] = [0, 0.6 * up, 0.2 * up]; return p

    def attack(u):   # a neck jab and a wing buffet
        w = bump(u, 0.0, 0.3, 0.45); f = bump(u, 0.32, 0.48, 1.0)
        p = wings(0.5 * w + 0.9 * f); p.update({'ewTpNeck0': [-0.25 * w + 0.35 * f, 0, 0], 'ewTpNeck1': [-0.2 * w + 0.4 * f, 0, 0], 'ewTpHead': [0.3 * f, 0, 0], 'ewTpBody': [-0.06 * w + 0.08 * f, 0, 0]})
        p['T'] = [0, 0.08 * w, 0.12 * f]; return p

    def cast(u):   # wings up and open wide, neck high
        k = bump(u, 0.0, 0.3, 1.0); s = math.sin(u * TAU * 3) * k
        p = wings(0.9 * k + 0.25 * s); p.update({'ewTpNeck0': [-0.15 * k, 0, 0], 'ewTpNeck1': [-0.15 * k, 0, 0], 'ewTpHead': [-0.2 * k, 0, 0]})
        p['T'] = [0, 0.06 + 0.15 * k, 0]; return p

    def hit(u):
        k = bump(u, 0.0, 0.15, 1.0)
        p = wings(-0.25 * k); p.update({'ewTpBody': [-0.1 * k, 0, 0.06 * k], 'ewTpNeck0': [-0.2 * k, 0.1 * k, 0], 'ewTpNeck1': [-0.2 * k, 0, 0]}); p['T'] = [0, 0.04, -0.08 * k]; return p

    def death(u):   # the neck droops, the wings fall flat, it settles onto its side
        k = float(sm(u, 0.05, 0.7))
        p = wings(1.0 * k); p.update({'ewTpBody': [0, 0, -0.9 * k], 'ewTpNeck0': [0.6 * k, 0, 0], 'ewTpNeck1': [0.9 * k, 0, 0], 'ewTpHead': [0.5 * k, 0, 0]})
        p['T'] = [-0.15 * k, 0.04 * (1 - k), 0]; return p
    return {'Idle': (2.6, idle), 'Walk': (1.0, walk), 'Glide': (1.3, glide), 'Attack': (0.85, attack), 'Cast': (1.2, cast), 'Hit': (0.5, hit), 'Death': (1.6, death)}


# THE ELEPHANT: pillar legs (front x ±0.17 z 0.1, back z -0.68), fan ears, the trunk raised, wooden tusks, the saddle cloth.
def eleg_mask(s, zc): return lambda P: side(P, s, 0.04) * (1 - sm(np.abs(P[:, 2] - zc), 0.16, 0.24)) * (1 - sm(P[:, 1], -0.42, -0.32))


F['elephant'] = dict(H=2.35, bones=[
    ('ewTpHips', 'ewTpRoot', [0, -0.1, -0.6], [0, -0.05, -0.15], None),
    ('ewTpChest', 'ewTpHips', [0, -0.05, -0.15], [0, 0.05, 0.3], None),
    ('ewTpHead', 'ewTpChest', [0, 0.2, 0.42], [0, 0.25, 0.7], lambda P: sm(P[:, 2], 0.3, 0.42) * sm(P[:, 1], -0.35, -0.2)),
    ('ewTpTrunk0', 'ewTpHead', [0, 0.1, 0.72], [0, 0.3, 0.82], lambda P: sm(P[:, 2], 0.66, 0.74) * sm(P[:, 1], -0.15, 0.0)),
    ('ewTpTrunk1', 'ewTpTrunk0', [0, 0.3, 0.82], [0, 0.55, 0.82], lambda P: sm(P[:, 1], 0.24, 0.34) * sm(P[:, 2], 0.66, 0.74)),
    ('ewTpTrunk2', 'ewTpTrunk1', [0, 0.55, 0.82], [0, 0.8, 0.78], lambda P: sm(P[:, 1], 0.5, 0.6) * sm(P[:, 2], 0.6, 0.7)),
    ('ewTpEarL', 'ewTpHead', [0.28, 0.25, 0.3], [0.45, 0.05, 0.22], lambda P: side(P, 1, 0.3) * sm(P[:, 2], 0.0, 0.1) * sm(P[:, 1], -0.25, -0.1)),
    ('ewTpEarR', 'ewTpHead', [-0.28, 0.25, 0.3], [-0.45, 0.05, 0.22], lambda P: side(P, -1, 0.3) * sm(P[:, 2], 0.0, 0.1) * sm(P[:, 1], -0.25, -0.1)),
    ('ewTpTail', 'ewTpHips', [0, 0.05, -0.9], [0, -0.3, -0.98], lambda P: 1 - sm(P[:, 2], -0.9, -0.84)),
] + [b for s, k in ((1, 'L'), (-1, 'R')) for b in (
    ('ewTpLegF%s0' % k, 'ewTpChest', [0.17 * s, -0.4, 0.12], [0.17 * s, -0.62, 0.12], eleg_mask(s, 0.12)),
    ('ewTpLegF%s1' % k, 'ewTpLegF%s0' % k, [0.17 * s, -0.62, 0.12], [0.17 * s, -0.83, 0.12], lambda P, s=s: eleg_mask(s, 0.12)(P) * sm(-P[:, 1], 0.55, 0.65)),
    ('ewTpLegB%s0' % k, 'ewTpHips', [0.17 * s, -0.4, -0.68], [0.17 * s, -0.62, -0.68], eleg_mask(s, -0.68)),
    ('ewTpLegB%s1' % k, 'ewTpLegB%s0' % k, [0.17 * s, -0.62, -0.68], [0.17 * s, -0.83, -0.68], lambda P, s=s: eleg_mask(s, -0.68)(P) * sm(-P[:, 1], 0.55, 0.65)),
)])


def elephant_clips():
    def legs(u, amp):
        out = {}
        for k, ph in (('FL', 0.0), ('BL', 0.25), ('FR', 0.5), ('BR', 0.75)):   # the elephant's lateral walk
            a = (u + ph) * TAU; sw = math.sin(a); fold = max(0.0, -math.cos(a))
            out['ewTpLeg%s0' % k] = [amp * sw, 0, 0]; out['ewTpLeg%s1' % k] = [(0.35 if k[0] == 'B' else -0.35) * fold, 0, 0]
        return out

    def idle(u):
        s = math.sin(u * TAU)
        return {'ewTpEarL': [0, 0.25 * math.sin(u * TAU * 2), 0], 'ewTpEarR': [0, -0.25 * math.sin(u * TAU * 2 + 0.6), 0], 'ewTpHead': [0.03 * s, 0.04 * s, 0],
                'ewTpTrunk0': [0.05 * s, 0, 0.04 * s], 'ewTpTrunk1': [0.08 * math.sin(u * TAU - 0.7), 0, 0.06 * s], 'ewTpTrunk2': [0.12 * math.sin(u * TAU - 1.4), 0, 0.08 * s],
                'ewTpTail': [0, 0, 0.3 * math.sin(u * TAU * 2)], 'T': [0, 0.008 * s, 0]}

    def walk(u):
        p = legs(u, 0.25); s = math.sin(u * TAU * 2)
        p.update({'ewTpChest': [0, 0, 0.03 * math.sin(u * TAU)], 'ewTpHead': [0.03 * s, 0.05 * math.sin(u * TAU), 0], 'ewTpEarL': [0, 0.15 * s, 0], 'ewTpEarR': [0, -0.15 * s, 0],
                  'ewTpTrunk1': [0.1 * math.sin(u * TAU), 0, 0.06 * math.sin(u * TAU)], 'ewTpTrunk2': [0.15 * math.sin(u * TAU - 1), 0, 0], 'ewTpTail': [0, 0, 0.3 * math.sin(u * TAU)],
                  'T': [0, 0.02 * abs(s), 0]})
        return p

    def throw(u):   # Elephant Clip: the trunk reaches down and forward, grabs, curls up and flings over its head
        r = bump(u, 0.0, 0.3, 0.5); f = bump(u, 0.42, 0.62, 1.0)
        return {'ewTpHead': [0.25 * r - 0.3 * f, 0, 0], 'ewTpChest': [0.05 * r - 0.08 * f, 0, 0],
                'ewTpTrunk0': [0.9 * r - 0.5 * f, 0, 0], 'ewTpTrunk1': [0.9 * r - 0.6 * f, 0, 0], 'ewTpTrunk2': [0.7 * r - 0.5 * f, 0, 0],
                'ewTpEarL': [0, 0.4 * f, 0], 'ewTpEarR': [0, -0.4 * f, 0], 'T': [0, 0.06 * f, 0.04 * r]}

    def attack(u):   # Hedge Slap as an elephant: a sideways swing of the trunk
        w = bump(u, 0.0, 0.3, 0.45); f = bump(u, 0.32, 0.5, 1.0)
        return {'ewTpHead': [0.1 * f, 0.2 * w - 0.25 * f, 0], 'ewTpTrunk0': [0.4 * f, 0, 0.3 * w - 0.5 * f], 'ewTpTrunk1': [0.4 * f, 0, 0.2 * w - 0.4 * f],
                'ewTpTrunk2': [0.3 * f, 0, 0.1 * w - 0.3 * f], 'T': [0, 0, 0.06 * f]}

    def trumpet(u):   # a cast: rears onto its back legs, trunk high
        k = bump(u, 0.0, 0.35, 1.0)
        return {'ewTpHips': [-0.28 * k, 0, 0], 'ewTpHead': [-0.15 * k, 0, 0], 'ewTpTrunk0': [-0.3 * k, 0, 0], 'ewTpTrunk1': [-0.3 * k, 0, 0], 'ewTpTrunk2': [-0.2 * k, 0, 0],
                'ewTpLegFL0': [-0.5 * k, 0, 0], 'ewTpLegFR0': [-0.4 * k, 0, 0], 'ewTpLegFL1': [-0.4 * k, 0, 0], 'ewTpLegFR1': [-0.3 * k, 0, 0],
                'ewTpLegBL0': [0.28 * k, 0, 0], 'ewTpLegBR0': [0.28 * k, 0, 0], 'ewTpEarL': [0, 0.5 * k, 0], 'ewTpEarR': [0, -0.5 * k, 0], 'T': [0, 0.05 * k, -0.1 * k]}

    def hit(u):
        k = bump(u, 0.0, 0.15, 1.0)
        return {'ewTpChest': [-0.05 * k, 0, 0.04 * k], 'ewTpHead': [-0.12 * k, 0.15 * k, 0], 'ewTpEarL': [0, -0.3 * k, 0], 'ewTpEarR': [0, 0.3 * k, 0], 'T': [0, 0, -0.08 * k]}

    def death(u):   # it sinks to its knees and rolls onto its side
        kn = float(sm(u, 0.0, 0.35)); k = float(sm(u, 0.3, 0.8))
        out = {'ewTpHips': [0, 0, -1.45 * k], 'ewTpHead': [0.2 * kn, 0, 0.2 * k], 'ewTpTrunk1': [0.5 * kn, 0, 0], 'ewTpTrunk2': [0.4 * kn, 0, 0]}
        for kk in ('FL', 'FR'): out['ewTpLeg%s0' % kk] = [-0.9 * kn * (1 - k), 0, 0]; out['ewTpLeg%s1' % kk] = [1.6 * kn * (1 - k), 0, 0]
        out['T'] = [-0.35 * k, -0.18 * kn * (1 - k), 0]; return out
    return {'Idle': (2.8, idle), 'Walk': (1.3, walk), 'Throw': (1.4, throw), 'Attack': (0.95, attack), 'Cast': (1.4, trumpet), 'Hit': (0.55, hit), 'Death': (1.8, death)}


CLIPS = {'lion': lion_clips, 'swan': swan_clips, 'elephant': elephant_clips}

# ─── 1. THE MESH ──────────────────────────────────────────────────────────────────────────────────────────────────────────────────
D = load(SRC); P = D['P']
fd = F[FORM]
y0 = P[:, 1].min()
S = fd['H'] / (P[:, 1].max() - y0)


def M(v): return (np.asarray(v, float) - np.array([0, y0, 0])) * S


# ─── 2. THE BONES + WEIGHTS ───────────────────────────────────────────────────────────────────────────────────────────────────────
bones = [('ewTpRoot', None, [0, y0, 0], [0, y0 + 0.05, 0], None)] + fd['bones']
names = [b[0] for b in bones]
W = np.zeros((len(P), len(bones)))
for i, (n, par, h, t, mask) in enumerate(bones):
    if n == 'ewTpRoot': continue
    d = seg_dist(P, h, t); w = 1.0 / (d + 0.015) ** 4
    if mask is not None: w *= np.clip(mask(P), 0, 1)
    W[:, i] = w
# a vertex no bone wants (all masked out) rides the nearest bone of its parent chain: the first unmasked one
none = W.sum(1) < 1e-9
if none.any():
    for i, (n, par, h, t, mask) in enumerate(bones):
        if mask is None and n != 'ewTpRoot': W[none, i] = 1.0 / (seg_dist(P[none], h, t) + 0.015) ** 4
W /= W.sum(1, keepdims=True) + 1e-12
# smooth over the welded mesh (Meshy splits vertices at UV seams: weld by position first)
key = np.round(P / 1e-5).astype(np.int64); _, inv = np.unique(key, axis=0, return_inverse=True); inv = inv.reshape(-1); nW = inv.max() + 1
T3 = inv[D['I']].reshape(-1, 3)
E = np.concatenate([T3[:, [0, 1]], T3[:, [1, 2]], T3[:, [2, 0]]]); E = np.concatenate([E, E[:, ::-1]])
Wv = np.zeros((nW, W.shape[1])); np.add.at(Wv, inv, W); cnt = np.bincount(inv, minlength=nW)[:, None]; Wv /= np.maximum(cnt, 1)
deg = np.bincount(E[:, 0], minlength=nW)[:, None]
for _ in range(3):
    acc = np.zeros_like(Wv); np.add.at(acc, E[:, 0], Wv[E[:, 1]])
    Wv = 0.5 * Wv + 0.5 * acc / np.maximum(deg, 1)
W = Wv[inv]
top = np.argsort(-W, 1)[:, :4]; TW = np.take_along_axis(W, top, 1); TW[TW < 0.02] = 0; TW /= TW.sum(1, keepdims=True) + 1e-12
JI = top.astype(np.uint16); JW = TW.astype(np.float32)
use = np.bincount(top[:, 0], minlength=len(bones))
print(FORM, 'verts', len(P), 'scale %.3f' % S, 'main-bone counts', dict(zip(names, use.tolist())))

Pm = M(P)
world = {b[0]: M(b[2]) for b in bones}

# ─── 3. THE CLIPS ─────────────────────────────────────────────────────────────────────────────────────────────────────────────────


def q_euler(rx, ry, rz):   # XYZ intrinsic (three.js 'XYZ')
    c1, c2, c3 = math.cos(rx / 2), math.cos(ry / 2), math.cos(rz / 2); s1, s2, s3 = math.sin(rx / 2), math.sin(ry / 2), math.sin(rz / 2)
    return [s1 * c2 * c3 + c1 * s2 * s3, c1 * s2 * c3 - s1 * c2 * s3, c1 * c2 * s3 + s1 * s2 * c3, c1 * c2 * c3 - s1 * s2 * s3]


clips = CLIPS[FORM]()

# ─── 4. WRITE THE GLB ─────────────────────────────────────────────────────────────────────────────────────────────────────────────
bin_ = bytearray(); views = []; accs = []


def addview(data, target=None):
    while len(bin_) % 4: bin_.append(0)
    off = len(bin_); bin_.extend(data); v = {'buffer': 0, 'byteOffset': off, 'byteLength': len(data)}
    if target: v['target'] = target
    views.append(v); return len(views) - 1


def addacc(arr, comp, typ, target=None, minmax=False):
    a = np.ascontiguousarray(arr); vi = addview(a.tobytes(), target)
    d = {'bufferView': vi, 'componentType': comp, 'count': int(a.shape[0]), 'type': typ}
    if minmax: d['min'] = a.min(0).tolist(); d['max'] = a.max(0).tolist()
    accs.append(d); return len(accs) - 1


nodes = []; nid = {}
for n, par, h, t, mask in bones:
    tr = world[n] - (world[par] if par else np.zeros(3))
    nodes.append({'name': n, 'translation': [float(x) for x in tr]}); nid[n] = len(nodes) - 1
    if par: nodes[nid[par]].setdefault('children', []).append(nid[n])
img = addview(D['IMG'])
prim = {'attributes': {'POSITION': addacc(Pm.astype(np.float32), 5126, 'VEC3', 34962, True), 'NORMAL': addacc(D['N'].astype(np.float32), 5126, 'VEC3', 34962),
                       'TEXCOORD_0': addacc(D['UV'], 5126, 'VEC2', 34962), 'JOINTS_0': addacc(JI, 5123, 'VEC4', 34962), 'WEIGHTS_0': addacc(JW, 5126, 'VEC4', 34962)},
        'indices': addacc(D['I'], 5125, 'SCALAR', 34963), 'material': 0}
ibm = []
for n in names:
    m = np.eye(4, dtype=np.float32); m[:3, 3] = -world[n].astype(np.float32); ibm.append(m.T.reshape(-1))
skin = {'name': 'ewTpSkin', 'joints': [nid[n] for n in names], 'inverseBindMatrices': addacc(np.array(ibm, np.float32), 5126, 'MAT4'), 'skeleton': nid['ewTpRoot']}
nodes.append({'name': 'ewTpMesh', 'mesh': 0, 'skin': 0}); mesh_node = len(nodes) - 1
nodes.append({'name': 'ewTopiary', 'children': [nid['ewTpRoot'], mesh_node], 'extras': {'form': FORM, 'height': fd['H']}}); top_node = len(nodes) - 1
anims = []
rootRest = world['ewTpRoot']
for cname, (dur, fn) in clips.items():
    N = max(8, int(round(dur * 30))); tt = np.array([dur * i / N for i in range(N + 1)], np.float32)
    poses = [fn(i / N) for i in range(N + 1)]
    touched = sorted(set(k for p in poses for k in p if k != 'T' and k in nid))
    samplers = []; channels = []
    ti = addacc(tt.reshape(-1, 1), 5126, 'SCALAR', None, True)
    for bn in touched + ['ewTpRoot']:
        q = np.array([q_euler(*(p.get(bn) or [0, 0, 0])) for p in poses], np.float32)
        samplers.append({'input': ti, 'output': addacc(q, 5126, 'VEC4'), 'interpolation': 'LINEAR'})
        channels.append({'sampler': len(samplers) - 1, 'target': {'node': nid[bn], 'path': 'rotation'}})
    tr = np.array([rootRest + np.asarray(p.get('T') or [0, 0, 0], float) for p in poses], np.float32)
    samplers.append({'input': ti, 'output': addacc(tr, 5126, 'VEC3'), 'interpolation': 'LINEAR'})
    channels.append({'sampler': len(samplers) - 1, 'target': {'node': nid['ewTpRoot'], 'path': 'translation'}})
    anims.append({'name': cname, 'samplers': samplers, 'channels': channels})
gl = {'asset': {'version': '2.0', 'generator': 'bake-topiary.py'}, 'scene': 0, 'scenes': [{'nodes': [top_node]}], 'nodes': nodes,
      'meshes': [{'name': 'ewTpBody', 'primitives': [prim]}], 'skins': [skin], 'animations': anims,
      'materials': [{'name': 'ewTpHedge', 'doubleSided': True, 'pbrMetallicRoughness': {'baseColorTexture': {'index': 0}, 'metallicFactor': 0.0, 'roughnessFactor': 1.0}}],
      'textures': [{'source': 0, 'sampler': 0}], 'samplers': [{'magFilter': 9729, 'minFilter': 9987}],
      'images': [{'bufferView': img, 'mimeType': D['mime']}], 'accessors': accs, 'bufferViews': views, 'buffers': [{'byteLength': 0}]}
while len(bin_) % 4: bin_.append(0)
gl['buffers'][0]['byteLength'] = len(bin_)
js = json.dumps(gl, separators=(',', ':')).encode()
while len(js) % 4: js += b' '
out = struct.pack('<III', 0x46546C67, 2, 12 + 8 + len(js) + 8 + len(bin_)) + struct.pack('<II', len(js), 0x4E4F534A) + js + struct.pack('<II', len(bin_), 0x004E4942) + bytes(bin_)
open(OUT, 'wb').write(out)
print('wrote', OUT, len(out), 'bytes;', len(names), 'bones;', 'clips', list(clips.keys()), '; %.2f m tall, %.2f m long' % (np.ptp(Pm[:, 1]), np.ptp(Pm[:, 2])))
