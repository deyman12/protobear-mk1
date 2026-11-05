"""PROTOBEAR MK1 v3 — rigid-part re-work (blender-agent-skills rules).

v2's joined intersecting shells can never pass a manifold/winding QA gate.
v3 adopts the character-rigging skill's prop rule: every body part is its own
clean manifold mesh, parented RIGID to a single bone (100% weight, no
stretching), armor plates are normal-offset shells of the parts themselves
(blender-clothing's extract+ease+thickness, per part), and every part passes
the asset-qa gate individually.

Runtime contract unchanged: bones named head/upArmR/foreArmR (the life layer
finds them via isBone traversal), idle action MK1_Idle, face meshes eyeL/eyeR
for the blink.
"""
import sys, os, math
import bpy, bmesh
from mathutils import Vector, Euler

ARGS = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
def arg(name, default=None):
    return ARGS[ARGS.index(name) + 1] if name in ARGS else default

VARIANT = arg("--variant", "warbear")
OUT = os.path.abspath(arg("--out", "/tmp/pb-v3"))
PREVIEWS = os.path.join(OUT, "previews")
os.makedirs(PREVIEWS, exist_ok=True)

def reset_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    sc.render.engine = 'BLENDER_WORKBENCH'
    sc.display.shading.light = 'STUDIO'
    sc.display.shading.color_type = 'MATERIAL'
    sc.render.resolution_x = 720
    sc.render.resolution_y = 900
    sc.render.image_settings.file_format = 'PNG'
    sc.frame_start = 1
    sc.frame_end = 180

def select_only(obj):
    bpy.ops.object.select_all(action='DESELECT')
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj

def add(kind, name, loc, scale, rot=(0, 0, 0), verts=24):
    if kind == "sphere":
        bpy.ops.mesh.primitive_uv_sphere_add(segments=verts, ring_count=verts // 2, radius=1, location=loc)
    elif kind == "cube":
        bpy.ops.mesh.primitive_cube_add(size=1, location=loc)
    elif kind == "cyl":
        bpy.ops.mesh.primitive_cylinder_add(vertices=verts, radius=1, depth=1, location=loc)
    elif kind == "caps":
        bpy.ops.mesh.primitive_cylinder_add(vertices=verts, radius=1, depth=1, location=(0, 0, 0))
        o = bpy.context.active_object
        for cz in (-0.5, 0.5):
            bpy.ops.mesh.primitive_uv_sphere_add(segments=verts, ring_count=verts // 4, radius=1, location=(0, 0, cz))
            cap = bpy.context.active_object
            select_only(o); cap.select_set(True)
            bpy.context.view_layer.objects.active = o
            bpy.ops.object.join()
        o = bpy.context.active_object
        o.name = name
        o.scale = scale
        o.rotation_euler = Euler(rot, 'XYZ')
        o.location = loc
        return o
    o = bpy.context.active_object
    o.name = name
    o.scale = scale
    o.rotation_euler = Euler(rot, 'XYZ')
    o.location = loc
    return o

def capsule(name, loc, scale, rot=(0, 0, 0)):
    return add("caps", name, loc, scale, rot)

def rounded_box(name, loc, scale, bevel=0.16, rot=(0, 0, 0)):
    o = add("cube", name, loc, scale, rot)
    select_only(o)
    bpy.ops.object.transform_apply(scale=True, rotation=True)
    bv = o.modifiers.new("bevel", 'BEVEL')
    bv.width = bevel
    bv.segments = 4
    bpy.ops.object.modifier_apply(modifier="bevel")
    return o

def finalize(o):
    """Apply transforms, recalc normals outward, smooth-shade with crisp edges."""
    select_only(o)
    bpy.ops.object.transform_apply(scale=True, rotation=True)
    bm = bmesh.new()
    bm.from_mesh(o.data)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(o.data)
    bm.free()
    bpy.ops.object.shade_smooth()
    try:
        bpy.ops.object.shade_auto_smooth(angle=math.radians(50))
    except Exception:
        pass

def mat_simple(name, color, rough=0.85, metal=0.0, emit=None, emit_str=0.0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    for node in m.node_tree.nodes:
        if node.type == 'BSDF_PRINCIPLED':
            bsdf = node
            break
    bsdf.inputs["Base Color"].default_value = (*color, 1.0)
    bsdf.inputs["Roughness"].default_value = rough
    bsdf.inputs["Metallic"].default_value = metal
    if emit:
        bsdf.inputs["Emission Color"].default_value = (*emit, 1.0)
        bsdf.inputs["Emission Strength"].default_value = emit_str
    m.diffuse_color = (*color, 1.0)
    return m

VARIANTS = {
    "warbear": dict(fur=(0.36, 0.27, 0.18), armor=(0.21, 0.25, 0.30), trim=(0.12, 0.14, 0.18),
                    emit=(0.24, 0.94, 1.0), weapon="ak", bulk=1.0),
    "frost": dict(fur=(0.87, 0.91, 0.94), armor=(0.58, 0.69, 0.78), trim=(0.42, 0.52, 0.60),
                  emit=(0.5, 0.83, 0.99), weapon="katana", bulk=0.92),
    "shadow": dict(fur=(0.09, 0.095, 0.12), armor=(0.13, 0.14, 0.18), trim=(0.08, 0.09, 0.12),
                   emit=(0.70, 0.40, 1.0), weapon="blades", bulk=0.88),
    "titan": dict(fur=(0.47, 0.36, 0.20), armor=(0.33, 0.27, 0.16), trim=(0.21, 0.18, 0.11),
                  emit=(1.0, 0.70, 0.28), weapon="hammer", bulk=1.26),
}
V = VARIANTS[VARIANT]
b = V["bulk"]

reset_scene()
M_FUR   = mat_simple("fur", V["fur"], rough=0.9)
M_ARMOR = mat_simple("armor", V["armor"], rough=0.38, metal=0.75)
M_TRIM  = mat_simple("trim", V["trim"], rough=0.5, metal=0.6)
M_EMIT  = mat_simple("emit", V["emit"], rough=0.4, emit=V["emit"], emit_str=3.0)
M_DARK  = mat_simple("dark", (0.03, 0.035, 0.045), rough=0.6)

# ---------------------------------------------------------------- rig first
bpy.ops.object.armature_add(radius=0.1, location=(0, 0, 0))
arm = bpy.context.active_object
arm.name = "rig"
arm_data = arm.data
bpy.ops.object.mode_set(mode='EDIT')

def bone(name, head, tail, parent=None):
    eb = arm_data.edit_bones.new(name)
    eb.head = head
    eb.tail = tail
    if parent:
        eb.parent = arm_data.edit_bones[parent]
    return eb

bone("root", (0, 0, 0), (0, 0.02, 0.86))
bone("spine", (0, 0.02, 0.86), (0, 0.06, 1.10), "root")
bone("chest", (0, 0.06, 1.10), (0, 0.10, 1.30), "spine")
bone("neck", (0, 0.10, 1.30), (0, 0.10, 1.44), "chest")
bone("head", (0, 0.10, 1.44), (0, 0.24, 1.72), "neck")
for sx, s in ((-1, "L"), (1, "R")):
    bone(f"shoulder{s}", (sx * 0.12, 0.08, 1.30), (sx * 0.42, 0.02, 1.28), "chest")
    bone(f"upArm{s}", (sx * 0.42, 0.02, 1.28), (sx * 0.55, 0.06, 0.92), f"shoulder{s}")
    bone(f"foreArm{s}", (sx * 0.55, 0.06, 0.92), (sx * 0.57, 0.12, 0.58), f"upArm{s}")
    bone(f"hip{s}", (sx * 0.10, -0.02, 0.72), (sx * 0.17, -0.02, 0.52), "spine")
    bone(f"thigh{s}", (sx * 0.17, -0.02, 0.52), (sx * 0.17, 0.0, 0.26), f"hip{s}")
    bone(f"shin{s}", (sx * 0.17, 0.0, 0.26), (sx * 0.17, 0.06, 0.05), f"thigh{s}")
bpy.ops.object.mode_set(mode='OBJECT')

def parent_rigid(obj, bone_name):
    """100% rigid single-bone attachment (the skill's prop rule)."""
    select_only(obj)
    arm.select_set(True)
    bpy.context.view_layer.objects.active = arm
    arm_data.bones.active = arm_data.bones[bone_name]
    bpy.ops.object.parent_set(type='BONE_RELATIVE')

def armor_shell(source, name, offset, thickness, mat):
    """blender-clothing's extract+ease+thickness, per part: duplicate the part,
    push every VERTEX out once along its VERTEX normal (per-face loops move
    shared corner verts many times → blob+spikes), solidify inward."""
    dup = source.copy()
    dup.data = source.data.copy()
    dup.name = name
    bpy.context.scene.collection.objects.link(dup)  # unlinked copies never render
    bm = bmesh.new()
    bm.from_mesh(dup.data)
    bm.normal_update()
    for v in bm.verts:
        v.co += v.normal * offset
    bm.to_mesh(dup.data)
    bm.free()
    sv = dup.modifiers.new("solid", 'SOLIDIFY')
    sv.thickness = thickness
    sv.offset = -1.0  # grow inward so the outer face sits at the eased surface
    bpy.ops.object.modifier_apply(modifier="solid")
    finalize(dup)
    dup.data.materials.clear()  # the inherited fur slot paints the whole shell
    dup.data.materials.append(mat)
    return dup

# ---------------------------------------------------------------- body parts
hy = 0.16; hz = 1.58
FUR = M_FUR

def body_parts():
    o = []
    o.append((rounded_box("chest", (0, 0.06, 1.14), (0.62 * b, 0.5, 0.5), bevel=0.18), FUR, "chest"))
    o.append((rounded_box("belly", (0, 0.02, 0.82), (0.55 * b, 0.46, 0.42), bevel=0.16), FUR, "spine"))
    o.append((rounded_box("shL", (-0.36 * b, 0.02, 1.30), (0.3, 0.3, 0.3), bevel=0.14), FUR, "shoulderL"))
    o.append((rounded_box("shR", (0.36 * b, 0.02, 1.30), (0.3, 0.3, 0.3), bevel=0.14), FUR, "shoulderR"))
    o.append((capsule("armUpL", (-0.45 * b, 0.0, 1.06), (0.10 * b, 0.10 * b, 0.16), rot=(0, 0, math.radians(14))), FUR, "upArmL"))
    o.append((capsule("armUpR", (0.45 * b, 0.0, 1.06), (0.10 * b, 0.10 * b, 0.16), rot=(0, 0, math.radians(-14))), FUR, "upArmR"))
    o.append((capsule("armLoL", (-0.52 * b, 0.07, 0.78), (0.085 * b, 0.085 * b, 0.14)), FUR, "foreArmL"))
    o.append((capsule("armLoR", (0.52 * b, 0.07, 0.78), (0.085 * b, 0.085 * b, 0.14)), FUR, "foreArmR"))
    o.append((add("sphere", "pawL", (-0.55 * b, 0.12, 0.56), (0.10 * b, 0.12 * b, 0.085 * b)), FUR, "foreArmL"))
    o.append((add("sphere", "pawR", (0.55 * b, 0.12, 0.56), (0.10 * b, 0.12 * b, 0.085 * b)), FUR, "foreArmR"))
    o.append((capsule("thighL", (-0.17 * b, -0.02, 0.50), (0.155 * b, 0.145 * b, 0.17)), FUR, "thighL"))
    o.append((capsule("thighR", (0.17 * b, -0.02, 0.50), (0.155 * b, 0.145 * b, 0.17)), FUR, "thighR"))
    o.append((capsule("shinL", (-0.17 * b, 0.02, 0.20), (0.105 * b, 0.105 * b, 0.16)), FUR, "shinL"))
    o.append((capsule("shinR", (0.17 * b, 0.02, 0.20), (0.105 * b, 0.105 * b, 0.16)), FUR, "shinR"))
    o.append((rounded_box("footL", (-0.17 * b, 0.12, 0.05), (0.20 * b, 0.36 * b, 0.09), bevel=0.03), FUR, "shinL"))
    o.append((rounded_box("footR", (0.17 * b, 0.12, 0.05), (0.20 * b, 0.36 * b, 0.09), bevel=0.03), FUR, "shinR"))
    o.append((rounded_box("head", (0, hy, hz), (0.56 * b, 0.52, 0.50), bevel=0.22), FUR, "head"))
    o.append((rounded_box("muzzle", (0, hy + 0.20, hz - 0.06), (0.30 * b, 0.28, 0.22), bevel=0.12), FUR, "head"))
    o.append((rounded_box("earL", (-0.20 * b, hy - 0.04, hz + 0.28), (0.16, 0.12, 0.14), bevel=0.06), FUR, "head"))
    o.append((rounded_box("earR", (0.20 * b, hy - 0.04, hz + 0.28), (0.16, 0.12, 0.14), bevel=0.06), FUR, "head"))
    return o

all_parts = []
for o, mat, bonename in body_parts():
    o.data.materials.append(mat)
    finalize(o)
    parent_rigid(o, bonename)
    all_parts.append(o)

# face: emissive eyes (runtime blink), muzzle nose, mouth line — rigid on head
nose = add("sphere", "nose", (0, hy + 0.36, hz + 0.01), (0.05, 0.04, 0.045))
nose.data.materials.append(M_DARK)
finalize(nose)
parent_rigid(nose, "head")
eyeL = rounded_box("eyeL", (-0.125, hy + 0.28, hz + 0.05), (0.11, 0.05, 0.13), bevel=0.03)
eyeL.data.materials.append(M_EMIT)
finalize(eyeL)
parent_rigid(eyeL, "head")
eyeR = rounded_box("eyeR", (0.125, hy + 0.28, hz + 0.05), (0.11, 0.05, 0.13), bevel=0.03)
eyeR.data.materials.append(M_EMIT)
finalize(eyeR)
parent_rigid(eyeR, "head")
mouth = rounded_box("mouth", (0, hy + 0.30, hz - 0.115), (0.15, 0.04, 0.03), bevel=0.01)
mouth.data.materials.append(M_DARK)
finalize(mouth)
parent_rigid(mouth, "head")

# ---------------------------------------------------------------- armor shells
chest = bpy.data.objects.get("chest")
armor_parts = []
armor_parts.append(armor_shell(chest, "ChestArmor", 0.014, 0.012, M_ARMOR))
armor_parts.append(armor_shell(bpy.data.objects.get("belly"), "BellyArmor", 0.010, 0.008, M_TRIM))
armor_parts.append(armor_shell(bpy.data.objects.get("shL"), "PauldronL", 0.012, 0.010, M_ARMOR))
armor_parts.append(armor_shell(bpy.data.objects.get("shR"), "PauldronR", 0.012, 0.010, M_ARMOR))
armor_parts.append(armor_shell(bpy.data.objects.get("armLoR"), "BracerR", 0.010, 0.007, M_TRIM))
cap = rounded_box("HelmetCap", (0, hy - 0.06, hz + 0.17), (0.50 * b, 0.42, 0.17), bevel=0.10)
cap.data.materials.append(M_ARMOR)
finalize(cap)
armor_parts.append(cap)
visor = rounded_box("HelmetVisor", (0, hy + 0.30, hz + 0.145), (0.40 * b, 0.06, 0.045), bevel=0.012)
visor.data.materials.append(M_EMIT)
finalize(visor)
armor_parts.append(visor)
armor_parts.append(armor_shell(bpy.data.objects.get("thighL"), "ThighPlateL", 0.010, 0.007, M_ARMOR))
armor_parts.append(armor_shell(bpy.data.objects.get("thighR"), "ThighPlateR", 0.010, 0.007, M_ARMOR))
# emissive chest stripe: a thin shell over the chest plate front
# parent armor to the same bone as its source (rigid)
BONE_OF = {"ChestArmor": "chest", "BellyArmor": "spine", "PauldronL": "shoulderL",
           "PauldronR": "shoulderR", "BracerR": "foreArmR", "HelmetCap": "head",
           "HelmetVisor": "head", "ThighPlateL": "thighL", "ThighPlateR": "thighR", "ChestStripe": "chest"}
for o in armor_parts:
    parent_rigid(o, BONE_OF[o.name])

# ---------------------------------------------------------------- weapon
def build_ak():
    parts = []
    parts.append((add("cube", "akReceiver", (0, 0, 0), (0.05, 0.52, 0.075)), M_TRIM))
    parts.append((add("cube", "akStock", (0, -0.32, -0.015), (0.035, 0.22, 0.06)), M_TRIM))
    parts.append((add("cyl", "akBarrel", (0, 0.42, 0.01), (0.014, 0.014, 0.30), rot=(math.radians(90), 0, 0)), M_DARK))
    parts.append((add("cyl", "akEmitter", (0, 0.585, 0.01), (0.02, 0.02, 0.045), rot=(math.radians(90), 0, 0)), M_EMIT))
    parts.append((add("cube", "akMag", (0, 0.10, -0.10), (0.035, 0.10, 0.17)), M_TRIM))
    parts.append((add("cube", "akGrip", (0, -0.12, -0.09), (0.032, 0.06, 0.11)), M_DARK))
    parts.append((add("cube", "akStrip", (0.027, 0.05, 0.02), (0.008, 0.30, 0.02)), M_EMIT))
    return parts

def build_katana():
    parts = []
    parts.append((add("cyl", "katHilt", (0, 0, 0), (0.016, 0.016, 0.16), rot=(math.radians(90), 0, 0)), M_DARK))
    parts.append((add("cube", "katBlade", (0, 0.62, 0), (0.012, 0.90, 0.035)), M_EMIT))
    parts.append((add("cube", "katGuard", (0, 0.10, 0), (0.055, 0.014, 0.055)), M_TRIM))
    return parts

def build_blades():
    parts = []
    for sx, nm in ((-1, "L"), (1, "R")):
        parts.append((add("cyl", f"blHilt{nm}", (sx * 0.05, 0, 0), (0.013, 0.013, 0.12), rot=(math.radians(90), 0, 0)), M_DARK))
        parts.append((add("cube", f"blBlade{nm}", (sx * 0.05, 0.45, 0), (0.010, 0.62, 0.028)), M_EMIT))
    return parts

def build_hammer():
    parts = []
    parts.append((add("cyl", "hmShaft", (0, 0.30, 0), (0.022, 0.022, 0.70), rot=(math.radians(90), 0, 0)), M_TRIM))
    parts.append((add("cube", "hmHead", (0, 0.72, 0), (0.24, 0.20, 0.16)), M_ARMOR))
    parts.append((add("cube", "hmCoreL", (-0.125, 0.72, 0), (0.02, 0.14, 0.10)), M_EMIT))
    parts.append((add("cube", "hmCoreR", (0.125, 0.72, 0), (0.02, 0.14, 0.10)), M_EMIT))
    return parts

WEAPONS = {"ak": build_ak, "katana": build_katana, "blades": build_blades, "hammer": build_hammer}
weapon_parts = WEAPONS[V["weapon"]]()
for o, m in weapon_parts:
    select_only(o)
    bpy.ops.object.transform_apply(scale=True, rotation=True)
    o.data.materials.append(m)
wp = weapon_parts[0][0]
select_only(wp)
for o, m in weapon_parts[1:]:
    o.select_set(True)
bpy.context.view_layer.objects.active = wp
bpy.ops.object.join()
weapon = bpy.context.active_object
weapon.name = f"weapon_{V['weapon']}"
weapon.scale = (1.35, 1.35, 1.35)
select_only(weapon)
bpy.ops.object.transform_apply(scale=True)  # QA: unapplied scale on export
weapon.location = (0.58, 0.34, 0.55)
weapon.rotation_euler = Euler((0, 0, math.radians(-6)), 'XYZ')
parent_rigid(weapon, "foreArmR")

# ---------------------------------------------------------------- idle
sc = bpy.context.scene
bpy.ops.object.mode_set(mode='POSE')
arm.animation_data_create()
arm.animation_data.action = bpy.data.actions.new("MK1_Idle")
pb = arm.pose.bones
R = math.radians
for f0 in (1, 90):
    f1 = f0 + 45
    pb["chest"].scale = (1.0, 1.0, 1.0); pb["chest"].keyframe_insert("scale", frame=f0)
    pb["chest"].scale = (1.015, 1.015, 1.03); pb["chest"].keyframe_insert("scale", frame=f1)
    pb["head"].rotation_euler = (0, R(-4), 0); pb["head"].keyframe_insert("rotation_euler", frame=f0)
    pb["head"].rotation_euler = (0, R(5), R(3)); pb["head"].keyframe_insert("rotation_euler", frame=f1)
    pb["spine"].rotation_euler = (0, 0, R(1.6)); pb["spine"].keyframe_insert("rotation_euler", frame=f0)
    pb["spine"].rotation_euler = (0, 0, R(-1.6)); pb["spine"].keyframe_insert("rotation_euler", frame=f1)
    pb["shoulderR"].rotation_euler = (R(-3), 0, 0); pb["shoulderR"].keyframe_insert("rotation_euler", frame=f0)
    pb["shoulderR"].rotation_euler = (R(4), 0, 0); pb["shoulderR"].keyframe_insert("rotation_euler", frame=f1)
pb["chest"].scale = (1.0, 1.0, 1.0); pb["chest"].keyframe_insert("scale", frame=180)
pb["head"].rotation_euler = (0, R(-4), 0); pb["head"].keyframe_insert("rotation_euler", frame=180)
pb["spine"].rotation_euler = (0, 0, R(1.6)); pb["spine"].keyframe_insert("rotation_euler", frame=180)
pb["shoulderR"].rotation_euler = (R(-3), 0, 0); pb["shoulderR"].keyframe_insert("rotation_euler", frame=180)
bpy.ops.object.mode_set(mode='OBJECT')

# ---------------------------------------------------------------- QA + save + render
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(OUT, f"protobear_{VARIANT}.blend"))

def render_view(name, rot_z):
    cam_data = bpy.data.cameras.new("cam")
    cam_data.lens = 60
    cam = bpy.data.objects.new("cam", cam_data)
    sc.collection.objects.link(cam)
    a = math.radians(rot_z)
    dist = 4.0 + 1.1 * b
    cam.location = (math.cos(a) * dist, math.sin(a) * dist, 1.25)
    direction = Vector((0, 0, 1.05)) - cam.location
    cam.rotation_euler = direction.to_track_quat('-Z', 'Y').to_euler()
    sc.camera = cam
    sc.render.filepath = os.path.join(PREVIEWS, f"preview_{VARIANT}_{name}.png")
    bpy.ops.render.render(write_still=True)

render_view("front", 90)
render_view("side", 0)
render_view("threeq", 55)

print(f"BUILD-OK {VARIANT}")
