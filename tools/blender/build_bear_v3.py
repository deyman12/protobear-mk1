"""PROTOBEAR MK1 v3 — rigid-part re-work (blender-agent-skills rules).

v2's joined intersecting shells can never pass a manifold/winding QA gate.
v3 adopts the character-rigging skill's prop rule: every body part is its own
clean manifold mesh, parented RIGID to a single bone (100% weight, no
stretching), armor plates are normal-offset shells of the parts themselves
(blender-clothing's extract+ease+thickness, per part), and every part passes
the asset-qa gate individually.

ART PASS (audit CHAR-001 / CHAR-002 / CHAR-003 / CHAR-004):
  * CHAR-001 — the face is rebuilt around bear anatomy instead of a box with
    decals: ellipsoid skull, snout that projects from the face, nose sitting at
    the snout TIP, a narrow brow visor slit under the helm rim (the old 0.40 m
    headband bar is gone), and larger ears with inner-ear colour.
  * CHAR-002 — every variant gets its own silhouette prop, not just its own
    colour: WARBEAR a comm mast + back pack, FROST a swept cryo radiator,
    SHADOW crossed back sheaths + mantle collar, TITAN exo shoulder blocks +
    spinal ridge. The four weapons are rebuilt with real heads (muzzle brake,
    disc-guarded tapered blade, twin sabers, two-faced hammer).
  * CHAR-003/004 — paw claws and the amber chest stripe from the pixel sprite,
    utility belt + pouches, knee pads and emissive boot soles.

Palette values come from src/content/characters.ts (sRGB hex) and are converted
to linear once here, so the Blender preview and the site show the same fur.

Pipeline contract unchanged: bones named head/upArmR/foreArmR (the life layer
finds them via isBone traversal), idle action MK1_Idle, face meshes eyeL/eyeR
for the blink, earL/earR for the twitch. Preview renders use the same framing
as before plus a head close-up and a 96 px-head thumbnail (CHAR-001 acceptance).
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
    sc.render.image_settings.compression = 100
    sc.frame_start = 1
    sc.frame_end = 180

def select_only(obj):
    bpy.ops.object.select_all(action='DESELECT')
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj

def add(kind, name, loc, scale, rot=(0, 0, 0), verts=24):
    if kind == "sphere":
        bpy.ops.mesh.primitive_uv_sphere_add(segments=verts, ring_count=max(6, verts // 2), radius=1, location=loc)
    elif kind == "cube":
        bpy.ops.mesh.primitive_cube_add(size=1, location=loc)
    elif kind == "cyl":
        bpy.ops.mesh.primitive_cylinder_add(vertices=verts, radius=1, depth=1, location=loc)
    o = bpy.context.active_object
    o.name = name
    o.scale = scale
    o.rotation_euler = rot if isinstance(rot, Euler) else Euler(rot, 'XYZ')
    o.location = loc
    return o

def cone(name, loc, radius, depth, rot=(0, 0, 0), verts=8):
    bpy.ops.mesh.primitive_cone_add(vertices=verts, radius1=radius, radius2=0.0,
                                    depth=depth, location=loc)
    o = bpy.context.active_object
    o.name = name
    o.rotation_euler = rot if isinstance(rot, Euler) else Euler(rot, 'XYZ')
    return o

def capsule(name, loc, radius, length, rot=(0, 0, 0), verts=28):
    """True capsule: round ends of `radius`, total length `length`.

    The v3 helper joined cylinder+spheres and then scaled the whole object by
    (r, r, length) — which stretched the end caps into cones and gave every
    limb a pointed tip. Geometry is built at final size here instead."""
    cyl = max(length - 2 * radius, 0.004)
    bpy.ops.mesh.primitive_cylinder_add(vertices=verts, radius=radius, depth=cyl, location=(0, 0, 0))
    o = bpy.context.active_object
    for cz in (-cyl / 2, cyl / 2):
        bpy.ops.mesh.primitive_uv_sphere_add(segments=verts, ring_count=max(8, verts // 3),
                                             radius=radius, location=(0, 0, cz))
        cap = bpy.context.active_object
        select_only(o)
        cap.select_set(True)
        bpy.context.view_layer.objects.active = o
        bpy.ops.object.join()
    o = bpy.context.active_object
    o.name = name
    o.rotation_euler = rot if isinstance(rot, Euler) else Euler(rot, 'XYZ')
    o.location = loc
    return o

def rounded_box(name, loc, scale, bevel=0.16, rot=(0, 0, 0)):
    o = add("cube", name, loc, scale, rot)
    select_only(o)
    bpy.ops.object.transform_apply(scale=True, rotation=True)
    bv = o.modifiers.new("bevel", 'BEVEL')
    bv.width = bevel
    bv.segments = 4
    bpy.ops.object.modifier_apply(modifier="bevel")
    return o

def ring(name, loc, major, minor, rot=(math.pi / 2, 0, 0), scale=(1, 1, 1)):
    bpy.ops.mesh.primitive_torus_add(location=loc, major_radius=major, minor_radius=minor,
                                     major_segments=40, minor_segments=10)
    o = bpy.context.active_object
    o.name = name
    o.rotation_euler = Euler(rot, 'XYZ')
    o.scale = scale
    return o

def band(name, loc, scale, zmin, zmax, ymin, thick, mat, xmin=None, xmax=None):
    """A curved shell cut from an ellipsoid — the only way a visor hugs a
    spherical skull. Filter the sphere to a front band, then solidify so the
    rim closes the shell (manifold)."""
    bpy.ops.mesh.primitive_uv_sphere_add(segments=48, ring_count=24, radius=1, location=loc)
    o = bpy.context.active_object
    o.name = name
    o.scale = scale
    select_only(o)
    # transform_apply defaults location=True in 5.x: applying it baked the
    # object origin into the verts, so the clip below ran against WORLD z and
    # either deleted the whole band (empty visor) or nothing at all (a helmet
    # shell swallowing the skull). Scale only — the clip needs local space.
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    bm = bmesh.new()
    bm.from_mesh(o.data)
    kill = [v for v in bm.verts
            if v.co.z < zmin or v.co.z > zmax or v.co.y < ymin
            or (xmin is not None and v.co.x < xmin) or (xmax is not None and v.co.x > xmax)]
    bmesh.ops.delete(bm, geom=kill, context='VERTS')
    bm.to_mesh(o.data)
    bm.free()
    sv = o.modifiers.new("solid", 'SOLIDIFY')
    sv.thickness = thick
    sv.offset = -1.0
    bpy.ops.object.modifier_apply(modifier="solid")
    o.data.materials.append(mat)
    finalize(o)
    return o

def reorigin(o, world_point=None):
    """Move the object origin to a point in world space, keeping geometry put.

    The life layer animates meshes by NODE scale/rotation, so an eye has to
    pivot at its own centre (a helmet-origin blink slid the lens down the
    face) and an ear has to pivot at its base (a centre pivot just pinwheels).
    """
    bm = bmesh.new()
    bm.from_mesh(o.data)
    if world_point is None:
        c = Vector()
        for v in bm.verts:
            c += v.co
        c /= max(1, len(bm.verts))
    else:
        c = Vector(world_point) - o.location
    for v in bm.verts:
        v.co -= c
    bm.to_mesh(o.data)
    bm.free()
    o.location = o.location + c

def finalize(o):
    """Apply transforms, recalc normals outward, smooth-shade with crisp edges."""
    select_only(o)
    # location stays on the object: every part keeps its own pivot, which is
    # what the rigid bone parenting and the runtime eye/ear animation need
    bpy.ops.object.transform_apply(location=False, scale=True, rotation=True)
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

def limb(name, a, b, r):
    """Capsule spanning two joint points, so a limb always meets its bones."""
    a = Vector(a)
    b = Vector(b)
    d = b - a
    rot = d.to_track_quat('Z', 'Y').to_euler()
    return capsule(name, (a + b) / 2, r, d.length, rot=rot)

def srgb_lin(h):
    h = h.lstrip("#")
    def f(c):
        c = int(c, 16) / 255.0
        return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4
    return tuple(f(h[i:i + 2]) for i in (0, 2, 4))

def dark_hex(h, k=0.16):
    """Darkened copy of a palette hex — the albedo under an emitter."""
    h = h.lstrip("#")
    return "#%02x%02x%02x" % tuple(min(255, int(int(h[i:i + 2], 16) * k)) for i in (0, 2, 4))

def mat_simple(name, hexcolor, rough=0.85, metal=0.0, emit=None, emit_str=0.0, lift=0.0,
               base=None):
    # `base` lets an emitter keep a dark glass albedo while it glows in its own
    # colour — sharing one colour for both washed every lens out to white
    color = tuple(max(c, lift) for c in srgb_lin(base or hexcolor))
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    bsdf = next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
    bsdf.inputs["Base Color"].default_value = (*color, 1.0)
    bsdf.inputs["Roughness"].default_value = rough
    bsdf.inputs["Metallic"].default_value = metal
    if emit:
        bsdf.inputs["Emission Color"].default_value = (*srgb_lin(emit), 1.0)
        bsdf.inputs["Emission Strength"].default_value = emit_str
    m.diffuse_color = (*color, 1.0)
    return m

# palette mirrors src/content/characters.ts — the site and these previews agree
VARIANTS = {
    "warbear": dict(fur="#6b5748", shade="#59473a", inner="#d9a5c4", muzzle="#e8ceb0",
                    armor="#39424f", trim="#2a3038", belt="#8a6a2f",
                    emit="#3ef0ff", accent="#ffb347", weapon="ak", bulk=1.0,
                    tilt=(-5, -7)),
    "frost": dict(fur="#e8eef2", shade="#cdd8de", inner="#d9a5c4", muzzle="#f4f7f9",
                  armor="#2b3d4d", trim="#22313d", belt="#5a7a8a",
                  emit="#7fd8ff", accent="#bfeaff", weapon="katana", bulk=0.94,                   tilt=(72, -14)),
    # shadow's armour is LIGHTER than its fur: a dark-on-dark palette erased
    # every plate and left the prop silhouettes invisible
    "shadow": dict(fur="#26282e", shade="#1c1e23", inner="#5a4450", muzzle="#4a4438",
                   armor="#333849", trim="#171a22", belt="#4a3560",
                   emit="#b366ff", accent="#8a5cf6", weapon="blades", bulk=0.9,
                   tilt=(86, -8)),
    "titan": dict(fur="#b98a3a", shade="#8f6728", inner="#d9a5c4", muzzle="#d9b06a",
                  armor="#3a2f1c", trim="#241d10", belt="#a67c2a",
                  emit="#ffb347", accent="#ffd58a", weapon="hammer", bulk=1.2,
                  tilt=(-72, -10)),
}
V = VARIANTS[VARIANT]
b = V["bulk"]

reset_scene()
M_FUR    = mat_simple("fur", V["fur"], rough=0.92)
M_SHADE  = mat_simple("furShade", V["shade"], rough=0.92)
M_MUZZLE = mat_simple("muzzle", V["muzzle"], rough=0.88)
M_INNER  = mat_simple("innerEar", V["inner"], rough=0.9)
# low metalness on purpose: there is no environment map in the preview, so a
# metallic armour reflects the black void and renders as a black egg. Painted
# gunmetal keeps the #39424f albedo readable.
M_ARMOR  = mat_simple("armor", V["armor"], rough=0.52, metal=0.15, lift=0.02)
M_TRIM   = mat_simple("trim", V["trim"], rough=0.55, metal=0.15, lift=0.016)
M_BELT   = mat_simple("belt", V["belt"], rough=0.5, metal=0.15)
M_EMIT   = mat_simple("emit", V["emit"], rough=0.22, metal=0.1, emit=V["emit"], emit_str=0.9,
                      base=dark_hex(V["emit"], 0.18))
M_ACCENT = mat_simple("accent", V["accent"], rough=0.4, metal=0.15, emit=V["accent"], emit_str=0.4,
                      base=dark_hex(V["accent"], 0.2))
# blade/edge parts need to out-glow the small accents; the runtime tints every
# material whose name contains "emit", so this one is named for that contract
M_EDGE   = mat_simple("emitEdge", V["emit"], rough=0.18, metal=0.1, emit=V["emit"], emit_str=2.2,
                      base=dark_hex(V["emit"], 0.22))
M_DARK   = mat_simple("dark", "#0b0d12", rough=0.6, lift=0.004)

# ---------------------------------------------------------------- rig first
bpy.ops.object.armature_add(radius=0.1, location=(0, 0, 0))
arm = bpy.context.active_object
arm.name = "rig"
arm_data = arm.data
bpy.ops.object.mode_set(mode='EDIT')

# both arms hang relaxed at the sides; the right paw carries the weapon
ELBOW_R = (0.55, 0.06, 0.92)
WRIST_R = (0.57, 0.12, 0.60)
ELBOW_L = (-0.55, 0.06, 0.92)
WRIST_L = (-0.57, 0.12, 0.60)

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
    elbow = ELBOW_R if s == "R" else ELBOW_L
    wrist = WRIST_R if s == "R" else WRIST_L
    bone(f"upArm{s}", (sx * 0.42, 0.02, 1.28), elbow, f"shoulder{s}")
    bone(f"foreArm{s}", elbow, wrist, f"upArm{s}")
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

def armor_shell(source, name, offset, thickness, mat, clip_y=None):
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
    if clip_y is not None:
        bmesh.ops.delete(bm, geom=[v for v in bm.verts if v.co.y < clip_y], context='VERTS')
    for v in bm.verts:
        v.co += v.normal * offset
    bm.to_mesh(dup.data)
    bm.free()
    sv = dup.modifiers.new("solid", 'SOLIDIFY')
    sv.thickness = thickness
    sv.offset = -1.0  # grow inward so the outer face sits at the eased surface
    select_only(dup)
    bpy.ops.object.modifier_apply(modifier="solid")
    finalize(dup)
    dup.data.materials.clear()  # the inherited slot would paint the whole shell
    dup.data.materials.append(mat)
    return dup

# ---------------------------------------------------------------- body parts
hy = 0.16; hz = 1.58
FUR = M_FUR

def body_parts():
    o = []
    o.append((rounded_box("chest", (0, 0.06, 1.14), (0.62 * b, 0.5, 0.5), bevel=0.18), FUR, "chest"))
    o.append((rounded_box("belly", (0, 0.02, 0.84), (0.56 * b, 0.46, 0.40), bevel=0.16), FUR, "spine"))
    o.append((rounded_box("shL", (-0.36 * b, 0.02, 1.30), (0.30, 0.30, 0.30), bevel=0.14), FUR, "shoulderL"))
    o.append((rounded_box("shR", (0.36 * b, 0.02, 1.30), (0.30, 0.30, 0.30), bevel=0.14), FUR, "shoulderR"))
    # arms follow the rig joints (limb() guarantees the parts meet the bones)
    o.append((limb("armUpL", (-0.42, 0.02, 1.28), ELBOW_L, 0.10 * b), FUR, "upArmL"))
    o.append((limb("armUpR", (0.42, 0.02, 1.28), ELBOW_R, 0.105 * b), FUR, "upArmR"))
    o.append((limb("armLoL", ELBOW_L, WRIST_L, 0.085 * b), FUR, "foreArmL"))
    o.append((limb("armLoR", ELBOW_R, WRIST_R, 0.09 * b), FUR, "foreArmR"))
    o.append((add("sphere", "pawL", (-0.58 * b, 0.13, 0.57), (0.105 * b, 0.12 * b, 0.10 * b)), FUR, "foreArmL"))
    o.append((add("sphere", "pawR", (0.58 * b, 0.13, 0.57), (0.105 * b, 0.12 * b, 0.10 * b)), FUR, "foreArmR"))
    # CHAR-003: three dark claws on each paw, angled forward and down
    for sx, s in ((-1, "L"), (1, "R")):
        for i, dx in enumerate((-0.042, 0.0, 0.042)):
            o.append((cone(f"claw{s}{i}", (sx * 0.58 * b + dx, 0.238, 0.508),
                           0.019 * b, 0.075, (math.radians(-72), 0, 0)), M_TRIM, f"foreArm{s}"))
    for sx, s in ((-1, "L"), (1, "R")):
        x = sx * 0.17 * b
        o.append((limb(f"thigh{s}", (x, -0.02, 0.64), (x, 0.01, 0.30), 0.155 * b), FUR, f"thigh{s}"))
        o.append((limb(f"shin{s}", (x, 0.01, 0.30), (x, 0.07, 0.09), 0.108 * b), FUR, f"shin{s}"))
    o.append((rounded_box("footL", (-0.17 * b, 0.12, 0.05), (0.20 * b, 0.36 * b, 0.09), bevel=0.03), FUR, "shinL"))
    o.append((rounded_box("footR", (0.17 * b, 0.12, 0.05), (0.20 * b, 0.36 * b, 0.09), bevel=0.03), FUR, "shinR"))
    # ---- head: ellipsoid skull, projecting snout, big ears (CHAR-001) ----
    o.append((add("sphere", "head", (0, hy, hz + 0.02), (0.31 * b, 0.285, 0.275), verts=40), FUR, "head"))
    o.append((rounded_box("snoutBridge", (0, hy + 0.235, hz + 0.05), (0.16 * b, 0.22, 0.10), bevel=0.045), FUR, "head"))
    o.append((rounded_box("muzzle", (0, hy + 0.28, hz - 0.055), (0.34 * b, 0.30, 0.215), bevel=0.085), M_MUZZLE, "head"))
    return o

all_parts = []
for o, mat, bonename in body_parts():
    o.data.materials.append(mat)
    finalize(o)
    parent_rigid(o, bonename)
    all_parts.append(o)

# face: nose at the snout tip, glowing eye lenses in dark sockets, mouth line
nose = add("sphere", "nose", (0, hy + 0.435, hz + 0.005), (0.062, 0.052, 0.047), verts=20)
nose.data.materials.append(M_DARK)
finalize(nose)
parent_rigid(nose, "head")

mouth = rounded_box("mouth", (0, hy + 0.428, hz - 0.095), (0.15, 0.035, 0.024), bevel=0.008)
mouth.data.materials.append(M_DARK)
finalize(mouth)
parent_rigid(mouth, "head")

# visor: a dark curved frame hugging the skull, with two curved emissive
# lens panels cut out of a slightly larger shell. Each lens is re-origined to
# its own centre so the life layer's `eyeL.scale.y` blink closes it in place.
frame = band("VisorFrame", (0, hy, hz + 0.02), (0.318 * b, 0.294, 0.284),
             zmin=-0.018, zmax=0.152, ymin=-0.02, thick=0.020, mat=M_DARK)
parent_rigid(frame, "head")
for sx, nm in ((-1, "L"), (1, "R")):
    lens = band(f"eye{nm}", (0, hy, hz + 0.02), (0.328 * b, 0.303, 0.293),
                zmin=0.012, zmax=0.118, ymin=0.03, thick=0.010, mat=M_EMIT,
                xmin=0.055 if sx > 0 else None, xmax=-0.055 if sx < 0 else None)
    reorigin(lens)
    parent_rigid(lens, "head")

# ears: outer shell + inner-ear disc joined into ONE named mesh so the life
# layer's rotation.z twitch moves both halves together
for sx, nm in ((-1, "L"), (1, "R")):
    outer = add("sphere", f"ear{nm}", (sx * 0.20 * b, hy - 0.02, hz + 0.285),
                (0.135, 0.115, 0.13), verts=28)
    outer.data.materials.append(M_SHADE)
    finalize(outer)
    inner = add("sphere", f"inner{nm}", (sx * 0.205 * b, hy + 0.062, hz + 0.283),
                (0.075, 0.05, 0.08), verts=20)
    inner.data.materials.append(M_INNER)
    finalize(inner)
    select_only(outer)
    inner.select_set(True)
    bpy.context.view_layer.objects.active = outer
    bpy.ops.object.join()
    # pivot at the ear base so the life layer's twitch flaps it from the skull
    reorigin(outer, (sx * 0.20 * b, hy - 0.02, hz + 0.165))
    parent_rigid(outer, "head")

# ---------------------------------------------------------------- armor
chest = bpy.data.objects.get("chest")
armor_parts = []
BONE_OF = {
    "ChestArmor": "chest", "PauldronL": "shoulderL",
    "PauldronR": "shoulderR",    "BracerL": "foreArmL", "BracerR": "foreArmR",
    "ThighPlateL": "thighL", "ThighPlateR": "thighR", "KneeL": "shinL", "KneeR": "shinR",
    "CoreFrame": "chest", "ChestCore": "chest", "ChestStripe": "spine", "Belt": "spine", "Buckle": "spine",
    "PouchL": "spine", "PouchR": "spine", "BootCapL": "shinL", "BootCapR": "shinR",
    "SoleL": "shinL", "SoleR": "shinR",
}
# a 3/4 cuirass: the shell is clipped at the back so the fur shows behind it
# (a full shell turned the whole torso into one black egg)
armor_parts.append(armor_shell(chest, "ChestArmor", 0.014, 0.012, M_ARMOR, clip_y=-0.10))
armor_parts.append(armor_shell(bpy.data.objects.get("shL"), "PauldronL", 0.012, 0.010, M_ARMOR))
armor_parts.append(armor_shell(bpy.data.objects.get("shR"), "PauldronR", 0.012, 0.010, M_ARMOR))
# forearm cuffs are sleeves, not shells over the whole limb: a shell ate the
# paw and left a pointed armour spike at the end of each arm
for s in ("L", "R"):
    elbow = ELBOW_L if s == "L" else ELBOW_R
    wrist = WRIST_L if s == "L" else WRIST_R
    cuff = limb(f"Bracer{s}", Vector(elbow).lerp(Vector(wrist), 0.42), wrist, 0.10 * b)
    cuff.data.materials.append(M_ARMOR)
    finalize(cuff)
    armor_parts.append(cuff)
armor_parts.append(armor_shell(bpy.data.objects.get("thighL"), "ThighPlateL", 0.010, 0.007, M_ARMOR, clip_y=-0.02))
armor_parts.append(armor_shell(bpy.data.objects.get("thighR"), "ThighPlateR", 0.010, 0.007, M_ARMOR, clip_y=-0.02))


# sprite parity: chest core, amber chest stripe (CHAR-004), belt + pouches.
# Every one of these sits OUTSIDE the armour shell (chest front y≈0.324,
# belly front y≈0.260) — placed inside, the stripe poked out only at the bevel.
coreFrame = rounded_box("CoreFrame", (0, 0.330, 1.175), (0.20, 0.03, 0.165), bevel=0.02)
coreFrame.data.materials.append(M_TRIM)
finalize(coreFrame)
armor_parts.append(coreFrame)
core = rounded_box("ChestCore", (0, 0.344, 1.175), (0.135, 0.03, 0.105), bevel=0.012)
core.data.materials.append(M_EMIT)
finalize(core)
armor_parts.append(core)
stripe = rounded_box("ChestStripe", (0, 0.272, 0.90), (0.30 * b, 0.03, 0.05), bevel=0.01)
stripe.data.materials.append(M_ACCENT)
finalize(stripe)
armor_parts.append(stripe)
# ring()'s default rotation stands a torus up in the XZ plane; a belt has to
# lie flat, or it shows up as two floating chips at the hips
belt = ring("Belt", (0, 0.02, 0.755), 0.275 * b, 0.038, rot=(0, 0, 0), scale=(1.0, 0.86, 1.0))
belt.data.materials.append(M_BELT)
finalize(belt)
armor_parts.append(belt)
buckle = rounded_box("Buckle", (0, 0.292, 0.755), (0.11, 0.045, 0.085), bevel=0.016)
buckle.data.materials.append(M_TRIM)
finalize(buckle)
armor_parts.append(buckle)
for sx, nm, x in ((-1, "L", -0.255 * b), (1, "R", 0.245 * b)):
    pouch = rounded_box(f"Pouch{nm}", (x, 0.105, 0.675), (0.105, 0.115, 0.15), bevel=0.025)
    pouch.data.materials.append(M_ARMOR)
    finalize(pouch)
    armor_parts.append(pouch)

# knee pads, boot caps, emissive soles
for sx, nm, x in ((-1, "L", -0.17 * b), (1, "R", 0.17 * b)):
    knee = rounded_box(f"Knee{nm}", (x, 0.155, 0.30), (0.175 * b, 0.10, 0.135), bevel=0.035)
    knee.data.materials.append(M_ARMOR)
    finalize(knee)
    armor_parts.append(knee)
    cap = rounded_box(f"BootCap{nm}", (x, 0.11, 0.077), (0.212 * b, 0.315 * b, 0.075), bevel=0.03)
    cap.data.materials.append(M_ARMOR)
    finalize(cap)
    armor_parts.append(cap)
    sole = rounded_box(f"Sole{nm}", (x, 0.115, 0.016), (0.208 * b, 0.35 * b, 0.028), bevel=0.008)
    sole.data.materials.append(M_EMIT)
    finalize(sole)
    armor_parts.append(sole)

for o in armor_parts:
    parent_rigid(o, BONE_OF[o.name])

# ---------------------------------------------------------------- props
# CHAR-002: one silhouette prop per variant, so the four read apart at a
# glance even in monochrome.
props = []

def prop(obj, mat, bone_name):
    obj.data.materials.append(mat)
    finalize(obj)
    props.append(obj)
    BONE_OF[obj.name] = bone_name

if VARIANT == "warbear":
    # comm mast over the right shoulder + a pack on the back
    prop(add("cyl", "MastRod", (0.30, -0.05, 1.60), (0.011, 0.011, 0.42), verts=10), M_TRIM, "chest")
    prop(add("sphere", "MastTip", (0.30, -0.05, 1.835), (0.026, 0.026, 0.03), verts=14), M_EMIT, "chest")
    # hugs the back plate (chest back is y≈-0.204) — a floating box read as debris
    pack = rounded_box("BackPack", (0, -0.245, 1.15), (0.32, 0.15, 0.30), bevel=0.045)
    prop(pack, M_ARMOR, "chest")
    for z in (1.08, 1.16, 1.24):
        prop(rounded_box(f"PackVent{z}", (0, -0.312, z), (0.18, 0.02, 0.020), bevel=0.006),
             M_EMIT, "chest")
    for sx, nm in ((-1, "L"), (1, "R")):
        prop(rounded_box(f"PackStrap{nm}", (sx * 0.20 * b, -0.09, 1.33),
                         (0.09, 0.30, 0.05), bevel=0.014,
                         rot=(math.radians(14), 0, 0)), M_TRIM, "chest")
elif VARIANT == "frost":
    # swept cryo radiator: two fins that clear the shoulder line so the
    # silhouette reads from the front, not just a glowing edge behind the back
    for sx, nm in ((-1, "L"), (1, "R")):
        a = sx * math.radians(22)  # tops lean outward
        rot = (0, 0, a)
        fin = rounded_box(f"CryoFin{nm}", (sx * 0.40, -0.26, 1.28),
                          (0.04, 0.40, 0.60), bevel=0.015, rot=rot)
        prop(fin, M_ARMOR, "chest")
        # emissive cap on the fin's leading (upper) edge
        cap = (sx * 0.40 + sx * 0.30 * math.sin(abs(a)), -0.26,
               1.28 + 0.30 * math.cos(abs(a)))
        prop(rounded_box(f"CryoEdge{nm}", cap, (0.06, 0.34, 0.035), bevel=0.008, rot=rot),
             M_EDGE, "chest")
    prop(rounded_box("CryoCore", (0, -0.235, 1.10), (0.24, 0.10, 0.22), bevel=0.03), M_TRIM, "chest")
elif VARIANT == "shadow":
    # crossed blade sheaths + mantle collar (officially, this unit has no back)
    for sx, nm in ((-1, "L"), (1, "R")):
        sheath = rounded_box(f"Sheath{nm}", (sx * 0.12, -0.225, 1.20),
                             (0.055, 0.06, 0.70), bevel=0.018,
                             rot=(0, sx * math.radians(38), 0))
        prop(sheath, M_ARMOR, "chest")
    collar = ring("Mantle", (0, 0.02, 1.36), 0.235 * b, 0.05, rot=(0, 0, 0), scale=(1.0, 0.9, 1.0))
    prop(collar, M_ARMOR, "chest")
elif VARIANT == "titan":
    # exo shoulder blocks + spinal ridge
    for sx, nm in ((-1, "L"), (1, "R")):
        # seated ON the pauldron (shoulder top 1.45 at b=1.2), not hovering
        block = rounded_box(f"ExoBlock{nm}", (sx * 0.42 * b, 0.0, 1.36),
                            (0.24, 0.28, 0.13), bevel=0.035,
                            rot=(0, sx * math.radians(-16), 0))
        prop(block, M_ARMOR, "shoulder" + nm)
        vent = rounded_box(f"ExoVent{nm}", (sx * 0.43 * b, 0.145, 1.40),
                           (0.15, 0.02, 0.03), bevel=0.006,
                           rot=(0, sx * math.radians(-16), 0))
        prop(vent, M_EDGE, "shoulder" + nm)
    # spinal ridge bites into the back plates instead of floating behind them
    for i, z in enumerate((1.30, 1.16, 1.02)):
        prop(rounded_box(f"Spine{i}", (0, -0.19, z), (0.13, 0.07, 0.09), bevel=0.02), M_TRIM, "chest")

for o in props:
    parent_rigid(o, BONE_OF[o.name])

# ---------------------------------------------------------------- weapons
# Local space: grip at the origin, barrel/blade along +Y, up is +Z.
def build_ak():
    parts = []
    parts.append((rounded_box("akReceiver", (0, 0.10, 0.02), (0.10, 0.46, 0.115), bevel=0.018), M_TRIM))
    parts.append((add("cube", "akRail", (0, 0.10, 0.092), (0.062, 0.40, 0.028)), M_DARK))
    parts.append((add("cube", "akSight", (0, 0.14, 0.132), (0.05, 0.09, 0.058)), M_DARK))
    parts.append((add("cube", "akSightLens", (0, 0.185, 0.132), (0.038, 0.012, 0.04)), M_EMIT))
    parts.append((add("cyl", "akBarrel", (0, 0.47, 0.03), (0.024, 0.024, 0.36), rot=(math.radians(90), 0, 0)), M_DARK))
    parts.append((rounded_box("akBrake", (0, 0.66, 0.03), (0.058, 0.11, 0.058), bevel=0.012), M_TRIM))
    parts.append((add("cube", "akMuzzle", (0, 0.725, 0.03), (0.034, 0.03, 0.034)), M_EMIT))
    parts.append((rounded_box("akStock", (0, -0.30, 0.0), (0.075, 0.32, 0.105), bevel=0.02,
                              rot=(math.radians(-6), 0, 0)), M_BELT))
    parts.append((rounded_box("akGrip", (0, -0.03, -0.10), (0.06, 0.09, 0.17), bevel=0.02,
                              rot=(math.radians(16), 0, 0)), M_DARK))
    parts.append((rounded_box("akMag", (0, 0.16, -0.14), (0.07, 0.13, 0.19), bevel=0.02,
                              rot=(math.radians(-12), 0, 0)), M_TRIM))
    parts.append((add("cube", "akCell", (0.052, 0.16, -0.15), (0.012, 0.10, 0.10)), M_EMIT))
    parts.append((add("cube", "akSelector", (-0.052, 0.02, 0.05), (0.012, 0.05, 0.028)), M_ACCENT))
    return parts, 0.85

def build_katana():
    parts = []
    parts.append((add("cyl", "katGrip", (0, -0.11, 0), (0.033, 0.033, 0.30), rot=(math.radians(90), 0, 0)), M_DARK))
    parts.append((add("cyl", "katPommel", (0, -0.27, 0), (0.038, 0.038, 0.035), rot=(math.radians(90), 0, 0)), M_BELT))
    parts.append((add("cyl", "katGuard", (0, 0.055, 0), (0.088, 0.088, 0.026), rot=(math.radians(90), 0, 0)), M_TRIM))
    # tapered energy blade: widening slab + angled tip
    # flat faces the camera when the blade is raised (a 1.6 cm edge read as a
    # needle from the front)
    parts.append((rounded_box("katBlade", (0, 0.52, 0.0), (0.052, 0.90, 0.016), bevel=0.006), M_EDGE))
    parts.append((add("cube", "katSpine", (0, 0.52, -0.012), (0.019, 0.90, 0.012)), M_TRIM))
    parts.append((rounded_box("katTip", (0, 1.01, 0.008), (0.05, 0.10, 0.016), bevel=0.004,
                              rot=(math.radians(-24), 0, 0)), M_EDGE))
    parts.append((add("cube", "katCollar", (0, 0.10, 0), (0.05, 0.05, 0.06)), M_TRIM))
    return parts, 0.78

def build_blades():
    parts = []
    for sx, nm in ((-1, "L"), (1, "R")):
        # twin sabers crossed in one fist: the two dark grips meet at the hub
        # and each blade runs out along its own grip axis, so the pair reads
        # as an X of blades with hilts — a bare glowing cross read as a
        # boomerang, and an offset centre hid two arms behind the forearm
        a = sx * math.radians(38)
        rot = (0, 0, a)
        dx, dy = -math.sin(a), math.cos(a)  # grip axis in the X-Y plane
        parts.append((rounded_box(f"blBlade{nm}", (dx * 0.34, dy * 0.34, 0),
                                  (0.050, 0.66, 0.014), bevel=0.005, rot=rot), M_EDGE))
        parts.append((rounded_box(f"blGrip{nm}", (-dx * 0.09, -dy * 0.09, 0),
                                  (0.048, 0.17, 0.048), bevel=0.010, rot=rot), M_DARK))
        parts.append((rounded_box(f"blGuard{nm}", (dx * 0.05, dy * 0.05, 0),
                                  (0.075, 0.035, 0.030), bevel=0.006, rot=rot), M_TRIM))
        # the sabre ends in the blade itself: separate tip boxes read as
        # detached emissive chips floating beside the fist
        # no spine strip here: a 5 cm "back edge" sat camera-side of a 4.6 cm
        # blade and hid it completely
    # one chunky hub in the fist anchors both sabres (two angled grips looked
    # like a broken pair of pliers)
    parts.append((add("cyl", "blHub", (0, -0.04, 0), (0.052, 0.052, 0.11), rot=(math.radians(90), 0, 0)), M_TRIM))
    return parts, 0.85

def build_hammer():
    parts = []
    parts.append((add("cyl", "hmShaft", (0, 0.22, 0), (0.03, 0.03, 1.02), rot=(math.radians(90), 0, 0)), M_BELT))
    parts.append((rounded_box("hmHead", (0, 0.74, 0), (0.34, 0.26, 0.30), bevel=0.035), M_ARMOR))
    for sx, nm in ((-1, "L"), (1, "R")):
        parts.append((add("cube", f"hmFace{nm}", (sx * 0.175, 0.74, 0), (0.022, 0.20, 0.22)), M_EDGE))
    parts.append((add("cube", "hmCore", (0, 0.74, 0.152), (0.10, 0.18, 0.02)), M_ACCENT))
    parts.append((rounded_box("hmCollar", (0, 0.48, 0), (0.10, 0.10, 0.10), bevel=0.02), M_TRIM))
    parts.append((add("cyl", "hmPommel", (0, -0.30, 0), (0.048, 0.048, 0.075), rot=(math.radians(90), 0, 0)), M_TRIM))
    # the 1.0 version was a sledgehammer the size of the bear itself
    return parts, 0.72

WEAPONS = {"ak": build_ak, "katana": build_katana, "blades": build_blades, "hammer": build_hammer}
weapon_parts, weapon_scale = WEAPONS[V["weapon"]]()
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
weapon.scale = (weapon_scale,) * 3
select_only(weapon)
bpy.ops.object.transform_apply(scale=True)  # QA: unapplied scale on export
# carried in the right paw. Tilt is per weapon: a rifle rides muzzle-forward
# beside the hip, the long blades angle up so they clear the floor.
weapon.location = (0.59, 0.16, 0.63 if V["weapon"] == "hammer" else 0.58)
weapon.rotation_euler = Euler((math.radians(V["tilt"][0]), 0, math.radians(V["tilt"][1])), 'XYZ')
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

# ---------------------------------------------------------------- QA
required = ["head", "upArmR", "foreArmR"]
missing = [n for n in required if n not in arm_data.bones]
face = [o.name for o in bpy.data.objects if o.type == 'MESH' and o.name in ("eyeL", "eyeR", "earL", "earR")]
tris = 0
for o in bpy.data.objects:
    if o.type != 'MESH':
        continue
    o.data.calc_loop_triangles()
    tris += len(o.data.loop_triangles)
if missing or len(face) != 4:
    print(f"QA-FAIL missing_bones={missing} face_meshes={face}")
    raise SystemExit(1)
print(f"QA-OK {VARIANT} meshes={sum(1 for o in bpy.data.objects if o.type == 'MESH')} tris={tris}")

# The .blend is saved BEFORE any camera/light/floor exists, so export_v3.py
# writes a clean asset scene (no studio objects in the GLB).
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(OUT, f"protobear_{VARIANT}.blend"))

ENGINE = arg("--engine", "eevee")
QA = os.path.abspath("audits/evidence")
os.makedirs(QA, exist_ok=True)

def studio():
    """Studio look-dev for the previews: this is what the model looks like
    under real lights (workbench MATERIAL mode flattens metals to black)."""
    sc.render.engine = 'BLENDER_EEVEE'
    sc.eevee.taa_render_samples = 128
    sc.view_settings.exposure = -0.2
    world = bpy.data.worlds.new("void")
    sc.world = world
    world.use_nodes = True
    bg = world.node_tree.nodes["Background"]
    bg.inputs[0].default_value = (0.012, 0.016, 0.024, 1.0)
    bg.inputs[1].default_value = 1.0
    bpy.ops.mesh.primitive_plane_add(size=16, location=(0, 0, 0))
    floor = bpy.context.active_object
    floor.name = "studio_floor"
    floor.data.materials.append(mat_simple("studio_floor", "#0b0e13", rough=0.9))

    def area(name, loc, target, energy, size, color):
        d = bpy.data.lights.new(name, 'AREA')
        d.energy = energy
        d.size = size
        d.color = color
        o = bpy.data.objects.new(name, d)
        sc.collection.objects.link(o)
        o.location = loc
        o.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler()

    area("key", (2.4, 3.2, 3.0), (0, 0, 1.2), 620, 3.0, (1.0, 0.95, 0.88))
    area("fill", (-3.0, 2.4, 1.5), (0, 0, 1.1), 170, 3.5, (0.7, 0.85, 1.0))
    area("rim", (-1.5, -3.3, 2.5), (0, 0, 1.3), 480, 2.5, (0.35, 0.88, 1.0))

if ENGINE == "eevee":
    studio()

def render_view(name, rot_z, dist=4.6, height=1.15, target=(0, 0, 1.0), res=(720, 900),
                lens=60, dest=None):
    cam_data = bpy.data.cameras.new("cam_" + name)
    cam_data.lens = lens
    cam = bpy.data.objects.new("cam_" + name, cam_data)
    sc.collection.objects.link(cam)
    a = math.radians(rot_z)
    cam.location = (math.cos(a) * dist, math.sin(a) * dist, height)
    direction = Vector(target) - cam.location
    cam.rotation_euler = direction.to_track_quat('-Z', 'Y').to_euler()
    sc.camera = cam
    sc.render.resolution_x, sc.render.resolution_y = res
    sc.render.filepath = dest or os.path.join(PREVIEWS, f"preview_{VARIANT}_{name}.png")
    bpy.ops.render.render(write_still=True)

# tracked previews (documentation)
render_view("front", 90)
render_view("side", 0)
render_view("threeq", 55)
# QA frames live under audits/ (git-ignored): face detail + the 96 px check
render_view("head", 35, dist=1.45, height=1.70, target=(0, 0.12, 1.60),
            res=(600, 600), lens=80, dest=os.path.join(QA, f"bear-{VARIANT}-head.png"))
# CHAR-001 acceptance: the head is ~96 px wide here (320 px / 2.06 m field)
render_view("thumb", 90, dist=3.44, height=1.05, target=(0, 0, 0.98), res=(320, 400),
            dest=os.path.join(QA, f"bear-{VARIANT}-thumb.png"))

print(f"BUILD-OK {VARIANT}")
