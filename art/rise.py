"""The picture on the first page: thin blades that lie flat on the left and rise to the right.
blender -b -P art/rise.py -- <out.png> <wide|tall> [width] [samples]"""
import bpy, sys, math
import numpy as np
from mathutils import Vector

out, shape, width, samples = (sys.argv[sys.argv.index('--') + 1:] + [None] * 4)[:4]
tall = shape == 'tall'
width, samples = int(width or 960), int(samples or 48)

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene

N, STEP, THICK, DEPTH, ROWS = 250, 0.12, 0.024, 13.0, 330
LENGTH = N * STEP
y = np.linspace(-DEPTH, DEPTH, ROWS)

def top(t):
    """Height of a blade along its depth. t runs from 0 on the left to 1 on the right."""
    lift = 0.04 + 5.4 * t ** 1.9
    crest = -3.4 + 5.2 * t + 0.9 * math.sin(t * 7.0)
    near = np.exp(-((y - crest) / (2.7 - 0.3 * t)) ** 2)
    far = 0.55 * np.exp(-((y - crest - 5.0 + 2.0 * t) / 2.6) ** 2)
    return 0.05 + lift * (near + far) + 0.05 * np.sin(y * 1.3 + t * 18) * t

verts, faces = [], []
for i in range(N):
    t = i / (N - 1)
    z = top(t)
    x = (i - N / 2) * STEP
    b = len(verts)
    for s in (-THICK, THICK):
        verts += [(x + s, float(a), float(h)) for a, h in zip(y, z)]
        verts += [(x + s, float(a), -0.6) for a in y]
    R = ROWS
    for k in range(R - 1):
        faces += [(b + k, b + k + 1, b + R + k + 1, b + R + k), (b + 2 * R + k + 1, b + 2 * R + k, b + 3 * R + k, b + 3 * R + k + 1), (b + k + 1, b + k, b + 2 * R + k, b + 2 * R + k + 1)]
mesh = bpy.data.meshes.new('blades'); mesh.from_pydata(verts, [], faces); mesh.update()
blades = bpy.data.objects.new('blades', mesh); scene.collection.objects.link(blades)

m = bpy.data.materials.new('oxblood'); m.use_nodes = True
p = m.node_tree.nodes['Principled BSDF']
p.inputs['Base Color'].default_value = (0.27, 0.006, 0.042, 1)
p.inputs['Roughness'].default_value = 0.34
p.inputs['Coat Weight'].default_value = 0.5
p.inputs['Coat Roughness'].default_value = 0.12
# Light from behind shines through, as in thin red glass.
p.inputs['Transmission Weight'].default_value = 0.0
p.inputs['Subsurface Weight'].default_value = 0.35
p.inputs['Subsurface Radius'].default_value = (0.5, 0.06, 0.05)
p.inputs['Subsurface Scale'].default_value = 0.25
mesh.materials.append(m)

world = bpy.data.worlds.new('sky'); scene.world = world; world.use_nodes = True
world.node_tree.nodes['Background'].inputs[0].default_value = (0.93, 0.86, 0.90, 1)
world.node_tree.nodes['Background'].inputs[1].default_value = 0.46

def area(at, to, size, power, colour):
    l = bpy.data.lights.new('l', 'AREA'); l.shape = 'RECTANGLE'; l.size, l.size_y = size; l.energy = power; l.color = colour
    o = bpy.data.objects.new('l', l); scene.collection.objects.link(o); o.location = at
    o.rotation_euler = (Vector(to) - Vector(at)).to_track_quat('-Z', 'Y').to_euler()
    o.visible_camera = False
area((15, 12, 7), (4, 0, 1.5), (7, 5), 7500, (1.0, 0.55, 0.36))      # low sun behind the crest
area((-9, 9, 5), (2, 0, 1), (9, 2), 1200, (0.98, 0.35, 0.50))         # crimson along the ridges
area((2, -13, 9), (4, 0, 2), (10, 3), 520, (0.85, 0.62, 0.72))       # soft light from the front

cam = bpy.data.cameras.new('c'); c = bpy.data.objects.new('c', cam); scene.collection.objects.link(c); scene.camera = c
at, to, cam.lens = ((-9.0, -14.0, 5.0), (0.9, 0, 2.3), 38) if not tall else ((-5.5, -15.0, 5.4), (2.6, 0, 1.5), 34)
c.location = at; c.rotation_euler = (Vector(to) - Vector(at)).to_track_quat('-Z', 'Y').to_euler()
cam.dof.use_dof = True; cam.dof.focus_distance = 15.5; cam.dof.aperture_fstop = 0.9

r = scene.render
r.resolution_x, r.resolution_y = width, round(width * (1.5 if tall else 0.5625))
r.engine = 'CYCLES'; scene.cycles.samples = samples; scene.cycles.use_denoising = True
r.film_transparent = True
prefs = bpy.context.preferences.addons['cycles'].preferences
for kind in ('OPTIX', 'CUDA', 'HIP', 'ONEAPI'):
    try:
        prefs.compute_device_type = kind; prefs.get_devices()
        if any(d.type == kind for d in prefs.devices):
            for d in prefs.devices: d.use = d.type == kind
            scene.cycles.device = 'GPU'; print('renders on', kind); break
    except Exception: pass
scene.view_settings.view_transform = 'AgX'; scene.view_settings.look = 'AgX - Medium High Contrast'
r.filepath = out; r.image_settings.file_format = 'PNG'; r.image_settings.color_mode = 'RGBA'
bpy.ops.render.render(write_still=True)
