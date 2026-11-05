"""Fix pass v2: delete region groups (garments already extracted), clean
weights to 4 deform influences, unweighted verts → nearest deform bone,
normals, materials, ground contact. Saves in place."""
import bpy, math
from mathutils import Vector

REGION_PREFIXES = ("Torso", "Head", "ShoulderL", "ShoulderR", "ArmL", "ArmR", "LegL", "LegR")

# 1) delete region vertex groups (their job — garment extraction — is done;
#    leaving them on pollutes the skin-weight QA)
body = bpy.data.objects.get("Body")
for name in [vg.name for vg in body.vertex_groups if vg.name.startswith(REGION_PREFIXES)]:
    body.vertex_groups.remove(body.vertex_groups[name])

# 2) weights: limit 4 deform influences, normalize, drop tiny weights
bpy.ops.object.select_all(action='DESELECT')
body.select_set(True)
bpy.context.view_layer.objects.active = body
bpy.ops.object.mode_set(mode='EDIT')
bpy.ops.mesh.select_all(action='SELECT')
bpy.ops.object.vertex_group_limit_total(group_select_mode='ALL', limit=4)
bpy.ops.object.vertex_group_normalize_all(group_select_mode='ALL', lock_active=False)
bpy.ops.object.mode_set(mode='OBJECT')

# 3) truly-unweighted verts (no deform-bone group) → nearest deform bone
bones = [b for b in body.parent.data.bones if b.use_deform]
fixed = 0
for v in body.data.vertices:
    has_deform = any(body.vertex_groups[g.group].name in
                     {b.name for b in bones} for g in v.groups)
    if has_deform:
        continue
    wpos = body.matrix_world @ v.co
    best, bd = None, 1e9
    for b in bones:
        d = min((wpos - b.head_local).length, (wpos - b.tail_local).length)
        if d < bd:
            bd, best = d, b.name
    if best:
        body.vertex_groups[best].add([v.index], 1.0, 'REPLACE')
        fixed += 1
print("UNWEIGHTED_FIXED", fixed)

# 4) mesh hygiene: dupes, ngons, winding, UVs, slots
bpy.ops.object.select_all(action='DESELECT')
body.select_set(True)
bpy.context.view_layer.objects.active = body
bpy.ops.object.mode_set(mode='EDIT')
bpy.ops.mesh.select_all(action='SELECT')
bpy.ops.mesh.remove_doubles(threshold=1e-4)
import bmesh
bm = bmesh.from_edit_mesh(body.data)
bm.faces.ensure_lookup_table()
for f in bm.faces:
    if len(f.verts) > 4:
        bmesh.ops.triangulate(bm, faces=[f])
bmesh.update_edit_mesh(body.data)
bpy.ops.mesh.select_all(action='SELECT')
bpy.ops.mesh.normals_make_consistent(inside=False)
if not body.data.uv_layers:
    body.data.uv_layers.new(name="UVMap")
try:
    bpy.ops.uv.smart_project(angle_limit=math.radians(66), island_margin=0.02)
except Exception as e:
    print("UV_SKIP", str(e)[:120])
bpy.ops.object.mode_set(mode='OBJECT')
bpy.ops.object.material_slot_remove_unused()
# ground contact
minz = min((body.matrix_world @ v.co).z for v in body.data.vertices)
body.location.z -= minz

# 5) garment normals (extracted shells were inside-out) + the z-fight nudge
for name in ["ChestArmor", "Helmet", "PauldronL", "PauldronR", "BracerR", "ThighPlateL", "ThighPlateR"]:
    o = bpy.data.objects.get(name)
    if not o:
        continue
    bpy.ops.object.select_all(action='DESELECT')
    o.select_set(True)
    bpy.context.view_layer.objects.active = o
    bpy.ops.object.mode_set(mode='EDIT')
    bpy.ops.mesh.select_all(action='SELECT')
    bpy.ops.mesh.normals_make_consistent(inside=False)
    bpy.ops.object.mode_set(mode='OBJECT')
r = bpy.data.objects.get("ThighPlateR")
if r:
    r.location.x += 0.002

# 6) armor material on every garment
armor = bpy.data.materials.get("armor")
for name in ["ChestArmor", "Helmet", "PauldronL", "PauldronR", "BracerR", "ThighPlateL", "ThighPlateR"]:
    o = bpy.data.objects.get(name)
    if o:
        o.data.materials.clear()
        o.data.materials.append(armor)

bpy.ops.wm.save_as_mainfile(filepath=bpy.data.filepath)
print("FIX-OK saved")
