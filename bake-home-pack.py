#!/usr/bin/env python3
"""bake-home-pack.py — THE PSX HOME INTERIOR PACK (2026-12-01, mondo's upload "PSX+Low-Poly+Home+Interior+Props+Pack.zip": "use it here
[the Conspiracy Theorist's garage + his podcast corner] and ... throughout the entire game in any interiors or rooms it would be appropriate").

    python3 -I bake-home-pack.py <pack>/GLB/psx-low-poly-home-interior-props-pack.glb <out dir>      (Pillow only, no Blender)

AQUICOR's pack is ONE GLB of 360+ pieces laid out on a show floor, the same make as the Storage & Construction pack, so this is
bake-construction-pack.py with the prefix `home_`: each piece its own GLB, UNCHANGED (the pack's own meshes, UVs and pictures, never
repainted, never resized), moved to the origin (centred in x and z, its lowest point at y 0); cut-out materials cutoff 0.5; NEAREST kept;
no metal, full roughness, Blender's KHR_materials_specular / _ior dropped; names spelled right and the pack's unnamed
pieces named for what they are (RENAME); the pack's BLEND materials with see-through pixels become cut-outs (MASK 0.5: the folding
screens, umbrellas, birdcage, wire basket); nine pieces whose picture is not in the GLB (blank discs, cigarette piles) are left out (SKIP).
R2: Assets/world/packs/aquicor_psx_home_interior/ · data.js HQ_CATALOGUE_ALL `home_*` · notes: docs/notes/models-assets.md
"THE PSX HOME INTERIOR PACK"."""
import sys, os, json, struct, io

SRC, OUT = sys.argv[-2], sys.argv[-1]
os.makedirs(OUT, exist_ok=True)
RENAME = {'old_wooden_ligth_grandfather_clock': 'old_wooden_light_grandfather_clock', 'wooden_red_plumger': 'wooden_red_plunger',
          'radio_02.001': 'radio_03', 'Cube.064': 'fluorescent_tube_light', 'Cube.079': 'cleaning_product_01', 'Cube.080': 'cleaning_product_02',
          'Cube.081': 'cleaning_product_03', 'Cube.082': 'cleaning_product_04'}

b = open(SRC, 'rb').read()
jl = struct.unpack_from('<I', b, 12)[0]
J = json.loads(b[20:20 + jl].decode('utf8'))
BIN = b[20 + jl + 8:]
N, ACC, BV = J['nodes'], J['accessors'], J['bufferViews']


def view(i):
    v = BV[i]
    o = v.get('byteOffset', 0)
    return BIN[o:o + v['byteLength']]


_alpha = {}


def has_alpha(img):
    if img not in _alpha:
        from PIL import Image
        im = Image.open(io.BytesIO(view(J['images'][img]['bufferView'])))
        if im.mode in ('RGBA', 'LA', 'PA') or 'transparency' in im.info:
            a = im.convert('RGBA').getchannel('A')
            h = a.histogram()
            _alpha[img] = sum(h[:128]) > 0.002 * a.size[0] * a.size[1]
        else:
            _alpha[img] = False
        _alpha[(img, 'px')] = list(im.size)
    return _alpha[img]


def subtree(i, at=(0, 0, 0)):
    t = N[i].get('translation', [0, 0, 0])
    at = (at[0] + t[0], at[1] + t[1], at[2] + t[2])
    yield i, at
    for c in N[i].get('children', []):
        yield from subtree(c, at)


SKIP = {'dvd_06', 'dvd_07', 'dvd_07.002', 'dvd_08', 'dvd_08.001', 'dvd_09', 'dvd_09.001', 'cigarette_butts_pile_01', 'cigarette_butts_pile_02'}   # their picture is not in the GLB: bare white discs / squares
rows = []
for root in J['scenes'][0]['nodes']:
    src_name = N[root]['name']
    if src_name in SKIP:
        continue
    name = 'home_' + RENAME.get(src_name, src_name)
    nodes = list(subtree(root))
    for i, _ in nodes:
        if any(k in N[i] for k in ('rotation', 'scale', 'matrix', 'skin')):
            raise SystemExit('a turned / scaled node, not handled: ' + N[i]['name'])
    mn, mx, tris = [1e9] * 3, [-1e9] * 3, 0
    for i, at in nodes:
        if 'mesh' not in N[i]:
            continue
        for p in J['meshes'][N[i]['mesh']]['primitives']:
            a = ACC[p['attributes']['POSITION']]
            for k in range(3):
                mn[k] = min(mn[k], a['min'][k] + at[k]); mx[k] = max(mx[k], a['max'][k] + at[k])
            tris += ACC[p['indices']]['count'] // 3
    # the new file: only what this piece names, re-numbered
    o = dict(asset={'version': '2.0', 'generator': 'bake-home-pack.py'}, scene=0, scenes=[{'nodes': [0]}], nodes=[], meshes=[],
             materials=[], textures=[], images=[], samplers=[], accessors=[], bufferViews=[], buffers=[{}])
    blob = bytearray()
    maps = {k: {} for k in ('node', 'mesh', 'mat', 'tex', 'img', 'smp', 'acc', 'bv')}

    def bv(i):
        if i not in maps['bv']:
            v = dict(BV[i]); data = view(i)
            while len(blob) % 4:
                blob.append(0)
            v['buffer'] = 0; v['byteOffset'] = len(blob); blob.extend(data)
            maps['bv'][i] = len(o['bufferViews']); o['bufferViews'].append(v)
        return maps['bv'][i]

    def acc(i):
        if i not in maps['acc']:
            a = dict(ACC[i]); a['bufferView'] = bv(a['bufferView'])
            maps['acc'][i] = len(o['accessors']); o['accessors'].append(a)
        return maps['acc'][i]

    cut, texs, px = False, [], None

    def mat(i):
        global cut, px
        if i not in maps['mat']:
            m = json.loads(json.dumps(J['materials'][i]))
            m.pop('extensions', None)
            pbr = m.setdefault('pbrMetallicRoughness', {})
            pbr['metallicFactor'] = 0; pbr['roughnessFactor'] = 1
            t = pbr.get('baseColorTexture')
            if t:
                ti = t['index']
                if ti not in maps['tex']:
                    T = dict(J['textures'][ti]); ii, si = T['source'], T.get('sampler')
                    if ii not in maps['img']:
                        im = dict(J['images'][ii]); im['bufferView'] = bv(im['bufferView'])
                        maps['img'][ii] = len(o['images']); o['images'].append(im)
                    T['source'] = maps['img'][ii]
                    if si is not None:
                        if si not in maps['smp']:
                            s = dict(J['samplers'][si]); s['magFilter'] = 9728; s['minFilter'] = 9984
                            maps['smp'][si] = len(o['samplers']); o['samplers'].append(s)
                        T['sampler'] = maps['smp'][si]
                    maps['tex'][ti] = len(o['textures']); o['textures'].append(T)
                    texs.append(J['images'][ii].get('name'))
                t['index'] = maps['tex'][ti]
                ii = J['textures'][ti]['source']
                has_alpha(ii)
                if m.get('alphaMode') in ('MASK', 'BLEND') and _alpha[ii]:   # the pack's BLEND cut-outs (the folding screens' lattice, the umbrellas, the birdcage bars) as a PSX cut-out
                    m['alphaMode'] = 'MASK'; m['alphaCutoff'] = 0.5; cut = True
                else:
                    m.pop('alphaMode', None); m.pop('alphaCutoff', None)
                px = px or _alpha[(ii, 'px')]
            maps['mat'][i] = len(o['materials']); o['materials'].append(m)
        return maps['mat'][i]

    for i, _ in nodes:
        maps['node'][i] = len(o['nodes']); o['nodes'].append(None)
    for i, _ in nodes:
        nd = dict(N[i])
        if 'children' in nd:
            nd['children'] = [maps['node'][c] for c in nd['children']]
        if 'mesh' in nd:
            mi = nd['mesh']
            if mi not in maps['mesh']:
                M = json.loads(json.dumps(J['meshes'][mi]))
                for p in M['primitives']:
                    p['attributes'] = {k: acc(v) for k, v in p['attributes'].items()}
                    p['indices'] = acc(p['indices'])
                    if 'material' in p:
                        p['material'] = mat(p['material'])
                maps['mesh'][mi] = len(o['meshes']); o['meshes'].append(M)
            nd['mesh'] = maps['mesh'][mi]
        if i == root:           # off the show floor: centred, the foot on the ground
            t = nd.get('translation', [0, 0, 0])
            nd['translation'] = [t[0] - (mn[0] + mx[0]) / 2, t[1] - mn[1], t[2] - (mn[2] + mx[2]) / 2]
            nd['name'] = name
        o['nodes'][maps['node'][i]] = nd
    for k in ('textures', 'images', 'samplers', 'materials'):
        if not o[k]:
            del o[k]
    while len(blob) % 4:
        blob.append(0)
    o['buffers'][0]['byteLength'] = len(blob)
    js = json.dumps(o, separators=(',', ':')).encode('utf8')
    js += b' ' * ((4 - len(js) % 4) % 4)
    path = os.path.join(OUT, name + '.glb')
    with open(path, 'wb') as f:
        f.write(b'glTF' + struct.pack('<II', 2, 12 + 8 + len(js) + 8 + len(blob)) + struct.pack('<I', len(js)) + b'JSON' + js
                + struct.pack('<I', len(blob)) + b'BIN\0' + bytes(blob))
    rows.append(dict(key=name, w=round(mx[0] - mn[0], 3), h=round(mx[1] - mn[1], 3), d=round(mx[2] - mn[2], 3), tris=tris, tex=texs, px=px,
                     cut=cut, bytes=os.path.getsize(path)))
json.dump(rows, open(os.path.join(OUT, '_pieces.json'), 'w'), indent=1)
print(len(rows), 'pieces,', sum(r['bytes'] for r in rows), 'bytes;', sum(1 for r in rows if r['cut']), 'cut-outs')
