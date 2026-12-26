# bake-paper-clips.py — THE PAPER STOCK, the metal half: a real bent-wire paperclip and a binder clip, rendered in
# Blender (Cycles) from straight above with the paper as a holdout, so each picture is only what stands in FRONT of the sheet.
#   python3 -I bake-paper-clips.py <studio.hdr> <out dir>        (needs `pip install bpy`)
# Writes clip.png, binder.png (RGBA, no shadow); bake-paper.py adds the shadow and packs them. Units = millimetres.
import bpy, sys, math, os
hdr, out = sys.argv[1], sys.argv[2]

def reset(w, h, scale, cy):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s = bpy.context.scene
    s.render.engine = 'CYCLES'; s.cycles.samples = 96; s.cycles.use_denoising = True
    s.render.film_transparent = True; s.render.resolution_x, s.render.resolution_y = w, h
    s.render.image_settings.file_format = 'PNG'; s.render.image_settings.color_mode = 'RGBA'
    s.view_settings.view_transform = 'Standard'
    wd = bpy.data.worlds.new('w'); s.world = wd; wd.use_nodes = True; n = wd.node_tree
    env = n.nodes.new('ShaderNodeTexEnvironment'); env.image = bpy.data.images.load(hdr)
    n.links.new(env.outputs[0], n.nodes['Background'].inputs[0]); n.nodes['Background'].inputs[1].default_value = 1.5
    cam = bpy.data.cameras.new('c'); cam.type = 'ORTHO'; cam.ortho_scale = scale; cam.clip_end = 1000
    co = bpy.data.objects.new('c', cam); co.location = (0, cy, 200); s.collection.objects.link(co); s.camera = co
    l = bpy.data.lights.new('k', 'AREA'); l.energy = 30000; l.size = 45; l.color = (1, .95, .86)
    lo = bpy.data.objects.new('k', l); lo.location = (-70, 90, 120); s.collection.objects.link(lo)
    lo.rotation_euler = (math.radians(-37), math.radians(-30), 0)
    # a wide soft box beside the camera: polished wire mirrors straight up, and an empty ceiling made it look black
    for x, y, e, sz in ((-60, 60, 260000, 150), (90, -40, 70000, 90)):
        l = bpy.data.lights.new('box', 'AREA'); l.energy = e; l.size = sz; l.color = (1, .98, .94)
        o = bpy.data.objects.new('box', l); o.location = (x, y, 260); s.collection.objects.link(o)
    return s

def mat(name, color, metal, rough, scratch=0.0):
    m = bpy.data.materials.new(name); m.use_nodes = True; n = m.node_tree; b = n.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (*color, 1); b.inputs['Metallic'].default_value = metal; b.inputs['Roughness'].default_value = rough
    if scratch:
        t = n.nodes.new('ShaderNodeTexNoise'); t.inputs['Scale'].default_value = 1.4; t.inputs['Detail'].default_value = 6
        c = n.nodes.new('ShaderNodeTexCoord'); n.links.new(c.outputs['Object'], t.inputs['Vector'])
        r = n.nodes.new('ShaderNodeMapRange'); r.inputs['To Min'].default_value = rough - scratch; r.inputs['To Max'].default_value = rough + scratch
        n.links.new(t.outputs[0], r.inputs[0]); n.links.new(r.outputs[0], b.inputs['Roughness'])
        u = n.nodes.new('ShaderNodeBump'); u.inputs['Strength'].default_value = .12; n.links.new(t.outputs[0], u.inputs['Height']); n.links.new(u.outputs[0], b.inputs['Normal'])
    return m

def wire(pts, r, m, cyclic=False):
    cu = bpy.data.curves.new('wire', 'CURVE'); cu.dimensions = '3D'; cu.bevel_depth = r; cu.bevel_resolution = 10; cu.use_fill_caps = True
    sp = cu.splines.new('POLY'); sp.points.add(len(pts) - 1); sp.use_cyclic_u = cyclic
    for p, q in zip(sp.points, pts): p.co = (*q, 1)
    sp.use_smooth = True
    o = bpy.data.objects.new('wire', cu); o.data.materials.append(m); bpy.context.scene.collection.objects.link(o); return o

def arc(cx, cy, r, a0, a1, n=28):
    return [(cx + r * math.cos(math.radians(a0 + (a1 - a0) * i / n)), cy + r * math.sin(math.radians(a0 + (a1 - a0) * i / n))) for i in range(n + 1)]

def line(a, b, n=16): return [(a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n) for i in range(n + 1)]

def holdout(top):     # the sheet: everything below its top edge and behind it is hidden
    bpy.ops.mesh.primitive_plane_add(size=1, location=(0, top - 100, 0)); o = bpy.context.object; o.scale = (200, 200, 1)
    o.is_holdout = True; o.visible_glossy = False; o.visible_diffuse = False

def bounce(top):      # what the metal sees under it: warm paper (seen by reflections only)
    bpy.ops.mesh.primitive_plane_add(size=1, location=(0, top - 100, -.02)); o = bpy.context.object; o.scale = (200, 200, 1)
    o.visible_camera = False; o.data.materials.append(mat('p', (.82, .74, .58), 0, .9))

def shoot(s, name): s.render.filepath = os.path.join(out, name); bpy.ops.render.render(write_still=True)

# ── the paperclip: the big loop lies on the sheet, the wire goes over the top edge and down behind it ──
s = reset(300, 780, 39, -9.5)
steel = mat('steel', (.56, .575, .6), 1, .17, .05); R = .68
path = line((-4.1, -5), (-4.1, -21)) + arc(0, -21, 4.1, 180, 360)[1:] + line((4.1, -21), (4.1, 4.6))[1:] + arc(.75, 4.6, 3.35, 0, 180)[1:] + line((-2.6, 4.6), (-2.6, -15))[1:] + arc(0, -15, 2.6, 180, 360)[1:] + line((2.6, -15), (2.6, -1))[1:]
top_i = next(i for i, p in enumerate(path) if p[1] > 1)
pts = []
for i, (x, y) in enumerate(path):
    k = (i - top_i) / 24; k = max(0, min(1, k)); z = R * 1.05 * (1 - k) + -R * 1.4 * k
    if i < 17: z += .25 * (1 - i / 16)      # the cut end lifts a hair
    pts.append((x, y, z))
wire(pts, R, steel); holdout(0); bounce(0); shoot(s, 'clip.png')

# ── the binder clip: black sprung steel over the edge, its wire handle folded down on the sheet ──
s = reset(640, 760, 48, -14.5)
black = mat('black', (.016, .016, .018), .25, .33, .1); wireM = mat('steel2', (.75, .75, .76), 1, .16, .05)
W = 34; H = 13.5
prof = [(3.0, 0.2), (2.6, 3.4), (1.6, 4.6), (-3, 3.7), (-8, 2.4), (-H + 1.2, 1.5), (-H + .2, 1.55), (-H - .5, 2.2), (-H - .4, 3.0), (-H + .3, 3.3), (-H + 1, 2.8)]
import bmesh
bm = bmesh.new(); rows = []
for i in range(41):
    x = -W / 2 + W * i / 40; rows.append([bm.verts.new((x, y, z)) for y, z in prof])
for a, b in zip(rows, rows[1:]):
    for j in range(len(prof) - 1): bm.faces.new((a[j], b[j], b[j + 1], a[j + 1]))
me = bpy.data.meshes.new('b'); bm.to_mesh(me); o = bpy.data.objects.new('b', me); s.collection.objects.link(o); me.materials.append(black)
for p in me.polygons: p.use_smooth = True
m = o.modifiers.new('sub', 'SUBSURF'); m.levels = m.render_levels = 3
m = o.modifiers.new('sol', 'SOLIDIFY'); m.thickness = .5
m = o.modifiers.new('bev', 'BEVEL'); m.width = .16; m.segments = 3
y0 = -H + .1; hw = [(-7.2, y0 + .75, 2.3), (-7.2, y0 + .3, 2.75)] + [(-7.2 + 1.0 * t, y0 - 13 * t, 2.6 - 1.6 * t) for t in [i / 14 for i in range(1, 15)]]
hw += [(x, y, 1.0) for x, y in arc(0, y0 - 13, 6.2, 180, 360)] + [(7.2 - 1.0 * t, y0 - 13 * t, 2.6 - 1.6 * t) for t in [i / 14 for i in range(14, 0, -1)]] + [(7.2, y0 + .3, 2.75), (7.2, y0 + .75, 2.3)]
wire(hw, .8, wireM); holdout(0); bounce(0); shoot(s, 'binder.png')
