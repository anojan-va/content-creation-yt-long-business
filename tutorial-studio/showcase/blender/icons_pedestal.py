# Blender MCP showcase: the kind of bpy script Claude sends through mcp-for-blender's execute_code tool.
# Glossy app-icon tiles orbiting above a chrome pedestal in a white studio sweep, slow camera push.
#   blender -b -P icons_pedestal.py -- --out /path/frame_ --frames 1-150 [--samples 24] [--res 1920x1080]
import bpy, math, sys
argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
opt = dict(zip(argv[::2], argv[1::2]))
OUT = opt.get("--out", "/tmp/icons_"); F0, F1 = map(int, opt.get("--frames", "1-150").split("-"))
SAMPLES = int(opt.get("--samples", 48)); RW, RH = map(int, opt.get("--res", "1920x1080").split("x"))

bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'; sc.cycles.samples = SAMPLES
# Ubuntu's Blender has no OpenImageDenoise: render undenoised and clean up with ffmpeg hqdn3d afterwards
sc.cycles.use_denoising = False
sc.cycles.max_bounces = 6; sc.cycles.glossy_bounces = 4; sc.cycles.transparent_max_bounces = 2
sc.cycles.sample_clamp_indirect = 3.0
sc.render.resolution_x, sc.render.resolution_y = RW, RH
sc.render.fps = int(opt.get('--fps', 30)); sc.frame_start, sc.frame_end = F0, F1
sc.view_settings.view_transform = 'AgX' if 'AgX' in [i.identifier for i in sc.view_settings.bl_rna.properties['view_transform'].enum_items] else 'Filmic'
looks = [i.identifier for i in sc.view_settings.bl_rna.properties['look'].enum_items]
sc.view_settings.look = next((l for l in looks if 'Punchy' in l or 'High Contrast' in l), 'None')

def mat(name, color, metal=0.0, rough=0.25, coat=0.0, emit=None, strength=0):
    m = bpy.data.materials.new(name); m.use_nodes = True
    b = m.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = (*color, 1); b.inputs["Metallic"].default_value = metal
    b.inputs["Roughness"].default_value = rough
    for k in ("Coat Weight", "Clearcoat"):
        if k in b.inputs: b.inputs[k].default_value = coat; break
    if emit:
        for k in ("Emission Color", "Emission"):
            if k in b.inputs: b.inputs[k].default_value = (*emit, 1); break
        b.inputs["Emission Strength"].default_value = strength
    return m

def hexc(h):
    h = h.lstrip('#'); c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple(x ** 2.2 for x in c)

# studio sweep (floor curving up into the back wall)
bpy.ops.mesh.primitive_plane_add(size=60, location=(0, 0, 0)); floor = bpy.context.object
bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.subdivide(number_cuts=40); bpy.ops.object.mode_set(mode='OBJECT')
for v in floor.data.vertices:
    if v.co.y > 4: v.co.z = (v.co.y - 4) ** 2 * 0.12
bpy.ops.object.shade_smooth(); floor.data.materials.append(mat("paper", (0.92, 0.92, 0.9), rough=0.6))

# chrome pedestal: two stacked bevelled cylinders
for r, h, z in ((2.2, 0.5, 0.25), (1.8, 0.35, 0.675)):
    bpy.ops.mesh.primitive_cylinder_add(vertices=96, radius=r, depth=h, location=(0, 0, z)); o = bpy.context.object
    bv = o.modifiers.new("bv", 'BEVEL'); bv.width = 0.06; bv.segments = 6; bv.limit_method = 'ANGLE'
    bpy.ops.object.shade_smooth(); o.data.materials.append(mat("chrome", (0.9, 0.9, 0.92), metal=1, rough=0.08))

# glossy icon tiles: rounded squares with a raised glyph
icons = [("#FF6B35", "#FFF3E0"), ("#7C3AED", "#EDE9FE"), ("#10B981", "#ECFDF5"), ("#2563EB", "#DBEAFE"), ("#F43F5E", "#FFE4E6"), ("#FACC15", "#422006")]
root = bpy.data.objects.new("orbit", None); sc.collection.objects.link(root); root.location = (0, 0, 2.3)
glyphs = ['circle', 'tri', 'bars', 'ring', 'diamond', 'play']
for k, (col, gl) in enumerate(icons):
    a = k / len(icons) * math.tau
    bpy.ops.mesh.primitive_cube_add(size=1, location=(0, 0, 0)); t = bpy.context.object
    t.scale = (1.15, 0.36, 1.15); bpy.ops.object.transform_apply(scale=True)
    bv = t.modifiers.new("bv", 'BEVEL'); bv.width = 0.17; bv.segments = 8
    bpy.ops.object.shade_smooth(); t.data.materials.append(mat(f"icon{k}", hexc(col), rough=0.18, coat=1.0))
    g = glyphs[k]
    if g in ('circle', 'ring'):
        bpy.ops.mesh.primitive_torus_add(major_radius=0.3, minor_radius=0.09 if g == 'ring' else 0.16, location=(0, -0.2, 0), rotation=(math.pi / 2, 0, 0))
    elif g == 'bars':
        bpy.ops.mesh.primitive_cube_add(size=1, location=(0, -0.2, 0)); bpy.context.object.scale = (0.55, 0.1, 0.13)
    else:
        bpy.ops.mesh.primitive_cone_add(vertices=3 if g in ('tri', 'play') else 4, radius1=0.34, depth=0.12, location=(0, -0.2, 0),
                                        rotation=(math.pi / 2, 0, -math.pi / 2 if g == 'play' else 0))
    gobj = bpy.context.object; bpy.ops.object.shade_smooth()
    gobj.data.materials.append(mat(f"glyph{k}", hexc(gl), rough=0.3, emit=hexc(gl), strength=0.6))
    gobj.parent = t
    pivot = bpy.data.objects.new(f"pv{k}", None); sc.collection.objects.link(pivot); pivot.parent = root
    pivot.rotation_euler = (0, 0, a)
    t.parent = pivot; t.location = (0, -3.0, 0.25 * math.sin(k * 1.7)); t.rotation_euler = (0.15, 0, 0)
    # each tile bobs and wobbles on its own phase
    for f in range(F0, F1 + 1, 10):
        ph = f / sc.render.fps * 1.6 + k
        t.location.z = 0.22 * math.sin(ph); t.rotation_euler = (0.15 + 0.12 * math.sin(ph * 0.8), 0, 0.25 * math.sin(ph * 0.6))
        t.keyframe_insert("location", frame=f); t.keyframe_insert("rotation_euler", frame=f)

root.rotation_euler = (0, 0, 0); root.keyframe_insert("rotation_euler", frame=F0)
root.rotation_euler = (0, 0, math.radians(-75)); root.keyframe_insert("rotation_euler", frame=F1)
for fc in root.animation_data.action.fcurves:
    for kp in fc.keyframe_points: kp.interpolation = 'LINEAR'

# lights: big soft key, rim, fill
def area(name, loc, rot, size, power, color=(1, 1, 1)):
    d = bpy.data.lights.new(name, 'AREA'); d.size = size; d.energy = power; d.color = color
    o = bpy.data.objects.new(name, d); sc.collection.objects.link(o); o.location = loc; o.rotation_euler = rot
area("key", (5, -6, 8), (math.radians(45), 0, math.radians(40)), 6, 1300)
area("rim", (-6, 5, 6), (math.radians(-50), 0, math.radians(-140)), 4, 1500, (0.85, 0.9, 1))
area("fill", (-6, -6, 3), (math.radians(70), 0, math.radians(-45)), 8, 300)
w = bpy.data.worlds.new("w"); sc.world = w; w.use_nodes = True
w.node_tree.nodes["Background"].inputs[0].default_value = (0.95, 0.95, 0.97, 1); w.node_tree.nodes["Background"].inputs[1].default_value = 0.2

cam_d = bpy.data.cameras.new("cam"); cam_d.lens = 50; cam_d.dof.use_dof = True; cam_d.dof.aperture_fstop = 4.0
cam = bpy.data.objects.new("cam", cam_d); sc.collection.objects.link(cam); sc.camera = cam
tgt = bpy.data.objects.new("tgt", None); sc.collection.objects.link(tgt); tgt.location = (0, 0, 1.9)
tc = cam.constraints.new('TRACK_TO'); tc.target = tgt; tc.track_axis = 'TRACK_NEGATIVE_Z'; tc.up_axis = 'UP_Y'
cam_d.dof.focus_object = tgt
for f, (x, y, z) in ((F0, (3.2, -12.5, 4.6)), (F1, (1.2, -10.0, 3.6))):
    cam.location = (x, y, z); cam.keyframe_insert("location", frame=f)

sc.render.image_settings.file_format = 'PNG'; sc.render.filepath = OUT
bpy.ops.render.render(animation=True)
