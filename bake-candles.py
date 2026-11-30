#!/usr/bin/env python3
"""bake-candles.py — THE PSX CANDLES (2026-11-30, mondo's upload to the R2 inbox `dirtymondo/inbox/candles/`: "added these candles ...
literally anywhere that could use candles").

    python3 -I bake-candles.py <CandlesBLEND/Candles.blend> <Textures/Candles.png> <out dir>          (needs `pip install bpy`)

The pack is ONE .blend of ten pieces on one 450 px colour sheet: four candlesticks (a candle on a turned holder), four loose candles and
two clumps of candles. This writes each piece as its own GLB, `cnd_<name>.glb`: the pack's own mesh, UVs and colour sheet UNCHANGED (never
repainted, never resized), Y up, standing on the ground at the origin, at a quarter of the pack's size (the pack's unit is not a metre: its
candlestick is 2.4 units; at a quarter it is a 0.6 m altar candlestick and the loose candles are 12 to 25 cm).
The pack's candles are NOT LIT (no flame anywhere in it). The game's are, so each candle gets a FLAME: two crossed cards over its top, on a
second material with its own small picture drawn here (16 x 32 px, the pack's sheet is not touched), cut out (alphaMode MASK) and self-lit
(emissive = the same picture), so it stays bright in a dark room. `--unlit` writes the pieces without it.
The material rows: NEAREST sampling (PS1 pixels), no metal, full roughness.
R2: Assets/world/packs/cgtrader_psx_candles/ · data.js HQ_CATALOGUE_ALL `cnd_*` · notes: docs/notes/models-assets.md "THE PSX CANDLES"."""
import bpy, bmesh, sys, os, json, struct, math
from mathutils import Vector, Matrix

args = [a for a in sys.argv if not a.startswith('--')]
UNLIT = '--unlit' in sys.argv
SRC, TEX, OUT = args[-3], args[-2], args[-1]
K = 0.25                                    # the pack's unit -> metres
NAMES = {1: 'stick_iron', 2: 'stick_slim', 3: 'stick_copper', 4: 'stick_brass', 5: 'candle_a', 6: 'candle_tall', 7: 'candle_stub',
         8: 'candle_fat', 9: 'clump_5', 10: 'clump_4'}
os.makedirs(OUT, exist_ok=True)
bpy.ops.wm.open_mainfile(filepath=SRC)
sheet = bpy.data.images.load(os.path.abspath(TEX))
sheet.pack()

# THE FLAME's picture: 16 x 32, drawn here (a tear of fire over a short black wick), row 0 at the bottom
FW, FH = 16, 32
ROWS = [  # top -> bottom; . clear, o orange, y yellow, w pale core, k wick
    '................', '.......o........', '.......o........', '.......oo.......', '......ooo.......', '......oyo.......',
    '......oyoo......', '.....ooyyo......', '.....oyyyo......', '.....oyyyoo.....', '....ooyyyyo.....', '....oyyyyyo.....',
    '....oyywyyoo....', '...ooywwyyyo....', '...oyywwwyyo....', '...oyywwwyyo....', '...oyywwwyyoo...', '...oyywwwwyyo...',
    '...oyywwwwyyo...', '...oyywwwwyyo...', '...ooywwwwyyo...', '....oyywwwyoo...', '....oyywwwyo....', '....ooywwyoo....',
    '.....oyywyo.....', '.....ooyyoo.....', '......okko......', '.......kk.......', '.......kk.......', '.......kk.......',
    '.......kk.......', '.......kk.......']
COL = {'.': (0, 0, 0, 0), 'o': (1.0, 0.42, 0.08, 1), 'y': (1.0, 0.78, 0.22, 1), 'w': (1.0, 0.97, 0.78, 1), 'k': (0.06, 0.04, 0.03, 1)}
fimg = bpy.data.images.new('cnd_flame', FW, FH, alpha=True)
px = []
for r in reversed(ROWS):
    for ch in r:
        px.extend(COL[ch])
fimg.pixels = px
fimg.file_format = 'PNG'
fimg.pack()

fmat = bpy.data.materials.new('cnd_flame')
fmat.use_nodes = True
nt = fmat.node_tree
bsdf = [n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED'][0]
tx = nt.nodes.new('ShaderNodeTexImage'); tx.image = fimg; tx.interpolation = 'Closest'
nt.links.new(tx.outputs['Color'], bsdf.inputs['Base Color'])
nt.links.new(tx.outputs['Alpha'], bsdf.inputs['Alpha'])
nt.links.new(tx.outputs['Color'], bsdf.inputs['Emission Color'])
bsdf.inputs['Emission Strength'].default_value = 1.0

for m in bpy.data.materials:
    if m is fmat or not m.node_tree:
        continue
    for n in m.node_tree.nodes:
        if n.type == 'TEX_IMAGE':
            n.image = sheet; n.interpolation = 'Closest'


def islands(bm):
    seen, out = set(), []
    for v in bm.verts:
        if v.index in seen:
            continue
        st, comp = [v], []
        while st:
            a = st.pop()
            if a.index in seen:
                continue
            seen.add(a.index); comp.append(a)
            st.extend(e.other_vert(a) for e in a.link_edges)
        out.append(comp)
    return out


def patch(path, name):
    b = open(path, 'rb').read()
    jl = struct.unpack_from('<I', b, 12)[0]
    j = json.loads(b[20:20 + jl].decode('utf8'))
    rest = b[20 + jl:]
    for m in j.get('materials', []):
        flame = m.get('name', '').startswith('cnd_flame')
        pbr = m.setdefault('pbrMetallicRoughness', {})
        pbr['metallicFactor'] = 0; pbr['roughnessFactor'] = 1
        if flame:
            m['alphaMode'] = 'MASK'; m['alphaCutoff'] = 0.5; m['doubleSided'] = True
        else:
            m['name'] = 'cnd_candles'; m.pop('alphaMode', None); m.pop('alphaCutoff', None)
    for s in j.get('samplers', []):
        s['magFilter'] = 9728; s['minFilter'] = 9984
    js = json.dumps(j, separators=(',', ':')).encode('utf8')
    js += b' ' * ((4 - len(js) % 4) % 4)
    open(path, 'wb').write(b'glTF' + struct.pack('<II', 2, 12 + 8 + len(js) + len(rest)) + struct.pack('<I', len(js)) + b'JSON' + js + rest)


rows = []
for o in sorted([o for o in bpy.data.objects if o.type == 'MESH'], key=lambda o: int(o.name.split('_')[1])):
    idx = int(o.name.split('_')[1])
    name = 'cnd_' + NAMES[idx] + ('_unlit' if UNLIT else '')
    me = o.data
    bm = bmesh.new(); bm.from_mesh(me)
    rot = Matrix.Rotation(o.rotation_euler.z, 4, 'Z')           # the piece's own turn kept; its place in the pack's row dropped
    bmesh.ops.transform(bm, matrix=Matrix.Scale(K, 4) @ rot, verts=bm.verts)
    z0 = min(v.co.z for v in bm.verts)
    cx = (min(v.co.x for v in bm.verts) + max(v.co.x for v in bm.verts)) / 2
    cy = (min(v.co.y for v in bm.verts) + max(v.co.y for v in bm.verts)) / 2
    bmesh.ops.translate(bm, vec=Vector((-cx, -cy, -z0)), verts=bm.verts)
    tops = []
    for comp in islands(bm):
        top = max(v.co.z for v in comp)
        tv = [v.co for v in comp if v.co.z > top - 1e-4]
        c = sum(tv, Vector()) / len(tv)
        r = max((v - c).length for v in tv)
        tops.append((c.x, c.y, top, r))
    uv = bm.loops.layers.uv.verify()
    if not UNLIT:
        if len(me.materials) < 2:
            me.materials.append(fmat)
        for (x, y, z, r) in tops:
            w, h = max(0.022, r * 1.0), max(0.022, r * 1.0) * 2.0          # the card: the picture is 1 x 2
            for ang in (math.radians(35), math.radians(125)):
                dx, dy = math.cos(ang) * w / 2, math.sin(ang) * w / 2
                vs = [bm.verts.new((x - dx, y - dy, z - h * 0.06)), bm.verts.new((x + dx, y + dy, z - h * 0.06)),
                      bm.verts.new((x + dx, y + dy, z + h * 0.94)), bm.verts.new((x - dx, y - dy, z + h * 0.94))]
                f = bm.faces.new(vs); f.material_index = 1
                for lp, t in zip(f.loops, ((0, 0), (1, 0), (1, 1), (0, 1))):
                    lp[uv].uv = t
    bm.normal_update()
    bm.to_mesh(me); bm.free()
    o.location = (0, 0, 0); o.rotation_euler = (0, 0, 0); o.scale = (1, 1, 1)
    bpy.ops.object.select_all(action='DESELECT')
    o.hide_set(False); o.select_set(True); bpy.context.view_layer.objects.active = o
    path = os.path.join(OUT, name + '.glb')
    bpy.ops.export_scene.gltf(filepath=path, export_format='GLB', use_selection=True, export_yup=True, export_apply=True,
                              export_image_format='AUTO', export_materials='EXPORT', export_animations=False, export_skins=False)
    patch(path, name)
    vz = [v.co.z for v in me.vertices]; vx = [v.co.x for v in me.vertices]; vy = [v.co.y for v in me.vertices]
    rows.append(dict(key=name, w=round(max(vx) - min(vx), 3), d=round(max(vy) - min(vy), 3), h=round(max(vz), 3),
                     wicks=[[round(t[0], 3), round(t[2], 3), round(-t[1], 3)] for t in tops], tris=sum(len(p.vertices) - 2 for p in me.polygons),
                     bytes=os.path.getsize(path)))
json.dump(rows, open(os.path.join(OUT, '_pieces.json'), 'w'), indent=1)
for r in rows:
    print(r)
