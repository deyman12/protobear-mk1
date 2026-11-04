"""PROTOBEAR MK1 — original character production pipeline (Blender 5.2).

Builds one stylized cybernetic bear per variant:
  anatomy  — anatomically-placed volumes (deep chest, heavy shoulders, thick
             neck, broad muzzle, plantigrade stance) unified by voxel remesh
             + smooth, so the result reads as a sculpt, not chained spheres
  armor    — hard-surface kit: chest plate, back frame, pauldrons, forearm
             guards, thigh plates, knee pads, helmet with visor (per-variant)
  weapon   — variant loadout attached to a real grip point on the R paw
  rig      — 16-bone armature, proximity-weighted single-shell mesh
  anim     — baked 6s idle loop: breath, weight shift, head scan, weapon sway
  output   — .blend source + GLB export + 3-view preview renders

Usage:
  blender --background --python build_bear.py -- --variant warbear --out <dir>
"""
import sys, os, math
import bpy
from mathutils import Vector, Euler

# ---------------------------------------------------------------- utilities

ARGS = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
def arg(name, default=None):
    return ARGS[ARGS.index(name) + 1] if name in ARGS else default

VARIANT = arg("--variant", "warbear")
OUT = os.path.abspath(arg("--out", "/tmp/pb-build"))
PREVIEWS = os.path.join(OUT, "previews")
os.makedirs(PREVIEWS, exist_ok=True)

def reset_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    sc.render.engine = 'BLENDER_WORKBENCH'
    sc.display.shading.light = 'STUDIO'
    sc.display.shading.color_type = 'MATERIAL'
    sc.render.film_transparent = False
    sc.render.resolution_x = 640
    sc.render.resolution_y = 800
    sc.render.image_settings.file_format = 'PNG'
    sc.frame_end = 180  # 6s @ 30fps

def select_only(obj):
    bpy.ops.object.select_all(action='DESELECT')
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj

def add_volume(kind, name, loc, scale, rot=(0, 0, 0), verts=24):
    """Add a primitive volume; joins into the anatomy later."""
    if kind == "sphere":
        bpy.ops.mesh.primitive_uv_sphere_add(segments=verts, ring_count=verts // 2, radius=1, location=loc)
    elif kind == "cube":
        bpy.ops.mesh.primitive_cube_add(size=1, location=loc)
    elif kind == "cyl":
        bpy.ops.mesh.primitive_cylinder_add(vertices=verts, radius=1, depth=1, location=loc)
    elif kind == "caps":
        # no capsule primitive in 5.x — build a UNIT capsule at the origin,
        # then transform the object (scale/rot/loc) as one piece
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
    return o

def join_and_sculpt(objs, name, voxel=0.055, relax=6):
    """Join volumes → voxel remesh (unions the overlaps) → relax → smooth shade."""
    for o in objs:
        select_only(o)
        bpy.ops.object.transform_apply(scale=True, rotation=True)
    select_only(objs[0])
    for o in objs[1:]:
        o.select_set(True)
    bpy.ops.object.join()
    body = bpy.context.active_object
    body.name = name
    # voxel remesh: welds overlapping shells into one watertight organic hull
    select_only(body)
    bpy.ops.object.mode_set(mode='OBJECT')
    body.data.remesh_voxel_size = voxel
    bpy.ops.object.voxel_remesh()
    # relax the voxel noise
    mod = body.modifiers.new("relax", 'SMOOTH')
    mod.iterations = relax
    mod.factor = 0.6
    bpy.ops.object.modifier_apply(modifier=mod.name)
    bpy.ops.object.shade_smooth()
    return body

def mat_simple(name, color, rough=0.85, metal=0.0, emit=None, emit_str=0.0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    bsdf = m.node_tree.nodes["Principled BSDF"]
    bsdf.inputs["Base Color"].default_value = (*color, 1.0)
    bsdf.inputs["Roughness"].default_value = rough
    bsdf.inputs["Metallic"].default_value = metal
    if emit:
        bsdf.inputs["Emission Color"].default_value = (*emit, 1.0)
        bsdf.inputs["Emission Strength"].default_value = emit_str
    # Workbench previews read the viewport display color, not the BSDF
    m.diffuse_color = (*color, 1.0)
    m.metallic = metal
    m.roughness = rough
    return m

def beveled_box(name, loc, scale, rot=(0, 0, 0), bevel=0.02):
    o = add_volume("cube", name, loc, scale, rot)
    select_only(o)
    bpy.ops.object.transform_apply(scale=True, rotation=True)
    mod = o.modifiers.new("bv", 'BEVEL')
    mod.width = bevel
    mod.segments = 3
    return o

# ---------------------------------------------------------------- variants

VARIANTS = {
    "warbear": dict(
        fur=(0.32, 0.25, 0.17), armor=(0.22, 0.26, 0.31), trim=(0.13, 0.15, 0.19),
        emit=(0.24, 0.94, 1.0), weapon="ak",
        bulk=1.0, height=1.0, hunch=0.06,
    ),
    "frost": dict(
        fur=(0.88, 0.92, 0.95), armor=(0.62, 0.72, 0.80), trim=(0.45, 0.55, 0.62),
        emit=(0.5, 0.83, 0.99), weapon="katana",
        bulk=0.92, height=1.05, hunch=0.0,
    ),
    "shadow": dict(
        fur=(0.075, 0.08, 0.10), armor=(0.14, 0.15, 0.19), trim=(0.09, 0.10, 0.13),
        emit=(0.70, 0.40, 1.0), weapon="blades",
        bulk=0.88, height=0.98, hunch=0.12,
    ),
    "titan": dict(
        fur=(0.45, 0.35, 0.20), armor=(0.32, 0.26, 0.16), trim=(0.20, 0.17, 0.11),
        emit=(1.0, 0.70, 0.28), weapon="hammer",
        bulk=1.28, height=1.02, hunch=0.10,
    ),
}
V = VARIANTS[VARIANT]

reset_scene()  # empty the factory default scene (default cube!)

# materials (created once, shared by all parts)
M_FUR   = mat_simple("fur", V["fur"], rough=0.92)
M_ARMOR = mat_simple("armor", V["armor"], rough=0.38, metal=0.75)
M_TRIM  = mat_simple("trim", V["trim"], rough=0.5, metal=0.6)
M_EMIT  = mat_simple("emit", V["emit"], rough=0.4, emit=V["emit"], emit_str=3.0)
M_DARK  = mat_simple("dark", (0.03, 0.035, 0.045), rough=0.6)

# ---------------------------------------------------------------- anatomy
# Units: meters. Ground at z=0. Bear ≈ 1.75 tall * height, heavy top half.
b = V["bulk"]; ht = V["height"]; hunch = V["hunch"]

def sphere(name, x, y, z, sx, sy, sz):
    return add_volume("sphere", name, (x, y, z), (sx, sy, sz))

anatomy = []
# pelvis + belly + deep chest — the bear center of mass sits forward
anatomy.append(sphere("pelvis", 0, -0.02, 0.80 * ht, 0.26 * b, 0.24 * b, 0.22 * b))
anatomy.append(sphere("belly", 0, 0.04, 1.00 * ht, 0.30 * b, 0.27 * b, 0.24 * b))
anatomy.append(sphere("chest", 0, 0.10, 1.22 * ht, 0.34 * b, 0.30 * b, 0.26 * b))
anatomy.append(sphere("upperchest", 0, 0.14, 1.38 * ht, 0.28 * b, 0.25 * b, 0.20 * b))
# shoulder mass — bears are shoulder-heavy, kept distinct from the chest
anatomy.append(sphere("shL", -0.34 * b, 0.02, 1.42 * ht, 0.16 * b, 0.16 * b, 0.16 * b))
anatomy.append(sphere("shR", 0.34 * b, 0.02, 1.42 * ht, 0.16 * b, 0.16 * b, 0.16 * b))
# neck — thick, short, hunched forward
anatomy.append(add_volume("cyl", "neck", (0, 0.10 + hunch * 2, 1.50 * ht), (0.15 * b, 0.15 * b, 0.20 * b),
                          rot=(math.radians(90 - hunch * 40), 0, 0)))
# head: cranium + broad muzzle + jaw + nose + ears
hy = 0.14 + hunch * 3; hz = 1.64 * ht
anatomy.append(sphere("cranium", 0, hy, hz, 0.20 * b, 0.19 * b, 0.18 * b))
anatomy.append(sphere("muzzle", 0, hy + 0.15 * b, hz - 0.04, 0.115 * b, 0.14 * b, 0.095 * b))
anatomy.append(sphere("jaw", 0, hy + 0.10 * b, hz - 0.10, 0.09 * b, 0.11 * b, 0.05 * b))
anatomy.append(sphere("nose", 0, hy + 0.26 * b, hz - 0.02, 0.035, 0.028, 0.028))
anatomy.append(sphere("earL", -0.115 * b, hy - 0.03, hz + 0.14 * b, 0.052, 0.02, 0.052))
anatomy.append(sphere("earR", 0.115 * b, hy - 0.03, hz + 0.14 * b, 0.052, 0.02, 0.052))
# arms: slight A-pose so the limbs read as separate volumes
armZ1, armZ2 = 1.40 * ht, 1.08 * ht
anatomy.append(add_volume("caps", "armUpL", (-0.45 * b, 0.0, (armZ1 + armZ2) / 2), (0.10 * b, 0.10 * b, (armZ1 - armZ2) / 2), rot=(0, 0, math.radians(14))))
anatomy.append(add_volume("caps", "armUpR", (0.45 * b, 0.0, (armZ1 + armZ2) / 2), (0.10 * b, 0.10 * b, (armZ1 - armZ2) / 2), rot=(0, 0, math.radians(-14))))
anatomy.append(add_volume("caps", "armLoL", (-0.52 * b, 0.08, 0.88 * ht), (0.085 * b, 0.085 * b, 0.24 * ht)))
anatomy.append(add_volume("caps", "armLoR", (0.52 * b, 0.08, 0.88 * ht), (0.085 * b, 0.085 * b, 0.24 * ht)))
anatomy.append(sphere("pawL", -0.53 * b, 0.13, 0.66 * ht, 0.10 * b, 0.12 * b, 0.085 * b))
anatomy.append(sphere("pawR", 0.53 * b, 0.13, 0.66 * ht, 0.10 * b, 0.12 * b, 0.085 * b))
# legs: heavy bear thighs, full overlapping chain down to plantigrade feet
anatomy.append(add_volume("caps", "thighL", (-0.17 * b, -0.02, 0.60 * ht), (0.15 * b, 0.14 * b, 0.20 * ht)))
anatomy.append(add_volume("caps", "thighR", (0.17 * b, -0.02, 0.60 * ht), (0.15 * b, 0.14 * b, 0.20 * ht)))
anatomy.append(add_volume("caps", "shinL", (-0.17 * b, 0.02, 0.24 * ht), (0.10 * b, 0.10 * b, 0.22 * ht)))
anatomy.append(add_volume("caps", "shinR", (0.17 * b, 0.02, 0.24 * ht), (0.10 * b, 0.10 * b, 0.22 * ht)))
anatomy.append(sphere("footL", -0.17 * b, 0.12, 0.05, 0.11 * b, 0.20 * b, 0.05))
anatomy.append(sphere("footR", 0.17 * b, 0.12, 0.05, 0.11 * b, 0.20 * b, 0.05))

body = join_and_sculpt(anatomy, "MK1_body", voxel=0.05, relax=7)
body.data.materials.append(M_FUR)

# muzzle + nose recolor (second pass: assign by proximity to muzzle center)
# simple approach: nose gets its own small sphere kept separate
nose = sphere("noseTip", 0, hy + 0.28 * b, hz - 0.01, 0.032, 0.026, 0.026)
nose.data.materials.append(M_DARK)

# ---------------------------------------------------------------- armor kit
def link(o, mat):
    o.data.materials.append(mat)
    return o

armor = []
# chest plate — layered hard plate EMBEDDED into the chest (no float)
armor.append(link(beveled_box("plateChest", (0, 0.30 + hunch, 1.24 * ht), (0.46 * b, 0.16, 0.36 * ht), bevel=0.03), M_ARMOR))
armor.append(link(beveled_box("plateChestLow", (0, 0.26 + hunch, 1.00 * ht), (0.38 * b, 0.13, 0.13 * ht), bevel=0.025), M_ARMOR))
# emissive chest stripe
armor.append(link(beveled_box("plateGlow", (0, 0.395 + hunch, 1.24 * ht), (0.28 * b, 0.045, 0.03), bevel=0.008), M_EMIT))
# back frame
armor.append(link(beveled_box("plateBack", (0, -0.22 + hunch, 1.22 * ht), (0.36 * b, 0.14, 0.34 * ht), bevel=0.02), M_TRIM))
# pauldrons — dome caps over the shoulder mass
for sx, nm in ((-1, "L"), (1, "R")):
    p = add_volume("sphere", f"pauldron{nm}", (sx * 0.40 * b, 0.04, 1.45 * ht), (0.165 * b, 0.16 * b, 0.14 * b))
    p.data.materials.append(M_ARMOR)
    armor.append(p)
    armor.append(link(beveled_box(f"pauldronTrim{nm}", (sx * 0.40 * b, 0.04, 1.37 * ht), (0.30 * b, 0.28 * b, 0.03), bevel=0.008), M_EMIT))
# forearm guards
for sx, nm in ((-1, "L"), (1, "R")):
    g = add_volume("cyl", f"guard{nm}", (sx * 0.37 * b, 0.08, 0.94 * ht), (0.105 * b, 0.105 * b, 0.26 * ht),
                   rot=(math.radians(4), 0, 0))
    g.data.materials.append(M_TRIM)
    armor.append(g)
# thigh + knee plates
for sx, nm in ((-1, "L"), (1, "R")):
    armor.append(link(beveled_box(f"thighPlate{nm}", (sx * 0.17 * b, 0.06, 0.70 * ht), (0.16 * b, 0.18, 0.22 * ht), bevel=0.02), M_ARMOR))
    k = add_volume("sphere", f"knee{nm}", (sx * 0.17 * b, 0.10, 0.48 * ht), (0.075 * b, 0.07, 0.06))
    k.data.materials.append(M_TRIM)
    armor.append(k)
# helmet: dome + brow + visor slot + chin guard
hd = add_volume("sphere", "helmDome", (0, hy - 0.01, hz + 0.05), (0.20 * b, 0.19 * b, 0.15 * b))
hd.data.materials.append(M_ARMOR)
armor.append(hd)
armor.append(link(beveled_box("helmBrow", (0, hy + 0.10 * b, hz + 0.10), (0.36 * b, 0.18 * b, 0.045), bevel=0.012), M_TRIM))
armor.append(link(beveled_box("helmVisor", (0, hy + 0.185 * b, hz + 0.02), (0.26 * b, 0.03, 0.075), bevel=0.01), M_EMIT))
armor.append(link(beveled_box("helmChin", (0, hy + 0.12 * b, hz - 0.12), (0.20 * b, 0.16 * b, 0.035), bevel=0.01), M_TRIM))
# ear armor rings
for sx, nm in ((-1, "L"), (1, "R")):
    e = add_volume("cyl", f"earGuard{nm}", (sx * 0.115 * b, hy - 0.02, hz + 0.16 * b), (0.06, 0.055, 0.02),
                   rot=(math.radians(100), 0, 0))
    e.data.materials.append(M_ARMOR)
    armor.append(e)

armor_group = armor + [nose]

# ---------------------------------------------------------------- weapon
def build_ak():
    parts = []
    parts.append(link(beveled_box("akReceiver", (0, 0, 0), (0.05, 0.52, 0.075), bevel=0.012), M_TRIM))
    parts.append(link(beveled_box("akStock", (0, -0.32, -0.015), (0.035, 0.22, 0.06), bevel=0.01), M_TRIM))
    parts.append(link(add_volume("cyl", "akBarrel", (0, 0.42, 0.01), (0.014, 0.014, 0.30), rot=(math.radians(90), 0, 0)), M_DARK))
    parts.append(link(add_volume("cyl", "akEmitter", (0, 0.585, 0.01), (0.02, 0.02, 0.045), rot=(math.radians(90), 0, 0)), M_EMIT))
    mag = beveled_box("akMag", (0, 0.10, -0.10), (0.035, 0.10, 0.17), rot=(math.radians(-28), 0, 0), bevel=0.01)
    parts.append(link(mag, M_TRIM))
    parts.append(link(beveled_box("akGrip", (0, -0.12, -0.09), (0.032, 0.06, 0.11), rot=(math.radians(-18), 0, 0), bevel=0.008), M_DARK))
    # energy cell glow strip
    parts.append(link(beveled_box("akStrip", (0.027, 0.05, 0.02), (0.008, 0.30, 0.02), bevel=0.004), M_EMIT))
    return parts

def build_katana():
    parts = []
    parts.append(link(add_volume("cyl", "katHilt", (0, 0, 0), (0.016, 0.016, 0.16), rot=(math.radians(90), 0, 0)), M_DARK))
    blade = beveled_box("katBlade", (0, 0.62, 0), (0.012, 0.90, 0.035), bevel=0.004)
    parts.append(link(blade, M_EMIT))
    parts.append(link(beveled_box("katGuard", (0, 0.10, 0), (0.055, 0.014, 0.055), bevel=0.005), M_TRIM))
    return parts

def build_blades():
    parts = []
    for sx, nm in ((-1, "L"), (1, "R")):
        parts.append(link(add_volume("cyl", f"blHilt{nm}", (sx * 0.05, 0, 0), (0.013, 0.013, 0.12), rot=(math.radians(90), 0, 0)), M_DARK))
        parts.append(link(beveled_box(f"blBlade{nm}", (sx * 0.05, 0.45, 0), (0.010, 0.62, 0.028), bevel=0.003), M_EMIT))
    return parts

def build_hammer():
    parts = []
    parts.append(link(add_volume("cyl", "hmShaft", (0, 0.30, 0), (0.022, 0.022, 0.70), rot=(math.radians(90), 0, 0)), M_TRIM))
    parts.append(link(beveled_box("hmHead", (0, 0.72, 0), (0.24, 0.20, 0.16), bevel=0.02), M_ARMOR))
    parts.append(link(beveled_box("hmCoreL", (-0.125, 0.72, 0), (0.02, 0.14, 0.10), bevel=0.006), M_EMIT))
    parts.append(link(beveled_box("hmCoreR", (0.125, 0.72, 0), (0.02, 0.14, 0.10), bevel=0.006), M_EMIT))
    return parts

WEAPONS = {"ak": build_ak, "katana": build_katana, "blades": build_blades, "hammer": build_hammer}
weapon_parts = WEAPONS[V["weapon"]]()
# weapon rides the right paw, muzzle forward
wp = weapon_parts[0]
# apply each part's transform BEFORE the join — joining into a
# non-uniformly-scaled active object multiplies local coords and explodes
for p in weapon_parts:
    select_only(p)
    bpy.ops.object.transform_apply(scale=True, rotation=True, location=False)
select_only(wp)
for p in weapon_parts[1:]:
    p.select_set(True)
bpy.context.view_layer.objects.active = wp
bpy.ops.object.join()
weapon = bpy.context.active_object
weapon.name = f"weapon_{V['weapon']}"
weapon.scale = (1.35, 1.35, 1.35)
weapon.location = (0.56 * b, 0.30, 0.62 * ht)
weapon.rotation_euler = Euler((0, 0, math.radians(-6)), 'XYZ')

# ---------------------------------------------------------------- rig
bpy.ops.object.armature_add(radius=0.1, location=(0, 0, 0))
arm = bpy.context.active_object
arm.name = "rig"
arm_data = arm.data
bpy.ops.object.mode_set(mode='EDIT')

def bone(name, head, tail):
    eb = arm_data.edit_bones.new(name)
    eb.head = head
    eb.tail = tail
    return eb

root = bone("root", (0, 0, 0), (0, 0.02, 0.9 * ht))
spine = bone("spine", (0, 0.02, 0.9 * ht), (0, 0.06, 1.22 * ht)); spine.parent = root
chest = bone("chest", (0, 0.06, 1.22 * ht), (0, 0.10, 1.46 * ht)); chest.parent = spine
neck = bone("neck", (0, 0.10, 1.46 * ht), (0, hy * 0.6, 1.60 * ht)); neck.parent = chest
head = bone("head", (0, hy * 0.6, 1.60 * ht), (0, hy + 0.05, hz + 0.05)); head.parent = neck
limbs = {}
for sx, s in ((-1, "L"), (1, "R")):
    sh = bone(f"shoulder{s}", (sx * 0.12 * b, 0.08, 1.42 * ht), (sx * 0.40 * b, 0.02, 1.40 * ht)); sh.parent = chest
    ua = bone(f"upArm{s}", (sx * 0.40 * b, 0.02, 1.40 * ht), (sx * 0.52 * b, 0.06, 1.08 * ht)); ua.parent = sh
    fa = bone(f"foreArm{s}", (sx * 0.52 * b, 0.06, 1.08 * ht), (sx * 0.53 * b, 0.12, 0.66 * ht)); fa.parent = ua
    limbs[s] = (sh, ua, fa)
for sx, s in ((-1, "L"), (1, "R")):
    hip = bone(f"hip{s}", (sx * 0.10 * b, -0.02, 0.84 * ht), (sx * 0.16 * b, -0.02, 0.64 * ht)); hip.parent = spine
    th = bone(f"thigh{s}", (sx * 0.16 * b, -0.02, 0.64 * ht), (sx * 0.16 * b, 0.0, 0.32 * ht)); th.parent = hip
    shn = bone(f"shin{s}", (sx * 0.16 * b, 0.0, 0.32 * ht), (sx * 0.16 * b, 0.06, 0.05)); shn.parent = th
bpy.ops.object.mode_set(mode='OBJECT')

# parent everything to the rig with automatic weights for the body,
# bone-parent for armor/weapon (attachment points)
def parent_bone(obj, bone_name):
    """Bone-relative parenting — preserves the object's world position."""
    select_only(obj)
    arm.select_set(True)
    bpy.context.view_layer.objects.active = arm
    arm_data.bones.active = arm_data.bones[bone_name]
    bpy.ops.object.parent_set(type='BONE_RELATIVE')

select_only(body)
arm.select_set(True)
bpy.context.view_layer.objects.active = arm
bpy.ops.object.parent_set(type='ARMATURE_AUTO')

ATTACH = {
    "plateChest": "chest", "plateChestLow": "spine", "plateGlow": "chest",
    "plateBack": "chest",
    "pauldronL": "shoulderL", "pauldronR": "shoulderR",
    "pauldronTrimL": "shoulderL", "pauldronTrimR": "shoulderR",
    "guardL": "foreArmL", "guardR": "foreArmR",
    "thighPlateL": "thighL", "thighPlateR": "thighR",
    "kneeL": "thighL", "kneeR": "thighR",
    "helmDome": "head", "helmBrow": "head", "helmVisor": "head", "helmChin": "head",
    "earGuardL": "head", "earGuardR": "head",
}
for o in armor_group:
    parent_bone(o, ATTACH.get(o.name, "chest"))
parent_bone(weapon, "foreArmR")

# ---------------------------------------------------------------- idle animation
sc = bpy.context.scene
sc.frame_start = 1
sc.frame_end = 180

def key(pose_bone, frame, loc=None, rot=None, scale=None):
    if loc is not None:
        pose_bone.location = loc
        pose_bone.keyframe_insert("location", frame=frame)
    if rot is not None:
        pose_bone.rotation_euler = rot
        pose_bone.keyframe_insert("rotation_euler", frame=frame)
    if scale is not None:
        pose_bone.scale = scale
        pose_bone.keyframe_insert("scale", frame=frame)

bpy.ops.object.mode_set(mode='POSE')
pb = arm.pose.bones
R = math.radians
# keys at 1 / 45 / 90 / 135 / 180 — 6s loop
for f0 in (1, 90):
    f1 = f0 + 45
    key(pb["chest"], f0, scale=(1.0, 1.0, 1.0))
    key(pb["chest"], f1, scale=(1.015, 1.015, 1.03))
    key(pb["head"], f0, rot=(0, R(-4), 0))
    key(pb["head"], f1, rot=(0, R(5), R(3)))
    key(pb["spine"], f0, rot=(0, 0, R(1.6)))
    key(pb["spine"], f1, rot=(0, 0, R(-1.6)))
    key(pb["shoulderR"], f0, rot=(R(-3), 0, 0))
    key(pb["shoulderR"], f1, rot=(R(4), 0, 0))
key(pb["chest"], 180, scale=(1.0, 1.0, 1.0))
key(pb["head"], 180, rot=(0, R(-4), 0))
key(pb["spine"], 180, rot=(0, 0, R(1.6)))
key(pb["shoulderR"], 180, rot=(R(-3), 0, 0))
bpy.ops.object.mode_set(mode='OBJECT')

# ---------------------------------------------------------------- save + export + previews
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(OUT, f"protobear_{VARIANT}.blend"))

glb_path = os.path.join(OUT, VARIANT + ".glb")
bpy.ops.export_scene.gltf(
    filepath=glb_path, export_format='GLB',
    export_animations=True, export_apply=True,
    export_skins=True, export_morph=False,
    use_selection=False,
)

def render_view(name, rot_z, rot_x=80, dist=None, hz_target=None):
    if dist is None:
        dist = 4.1 + 1.2 * V["bulk"] * V["height"]
    if hz_target is None:
        hz_target = 1.0 * ht
    sc.render.engine = 'BLENDER_WORKBENCH'
    cam_data = bpy.data.cameras.new("cam")
    cam_data.lens = 60
    cam = bpy.data.objects.new("cam", cam_data)
    sc.collection.objects.link(cam)
    a = math.radians(rot_z)
    cx = math.cos(a) * dist
    cy = math.sin(a) * dist
    cam.location = (cx, cy, hz_target + 0.35)
    # aim at the chest for a full-body frame
    direction = Vector((0, 0, hz_target)) - cam.location
    cam.rotation_euler = direction.to_track_quat('-Z', 'Y').to_euler()
    sc.camera = cam
    sc.render.filepath = os.path.join(PREVIEWS, f"preview_{VARIANT}_{name}.png")
    bpy.ops.render.render(write_still=True)

render_view("front", 90)
render_view("side", 0)
render_view("threeq", 55)

print(f"BUILD-OK {VARIANT}")
