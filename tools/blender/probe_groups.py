import bpy
body = bpy.data.objects.get("Body")
if body:
    print("BODY_VERTS", len(body.data.vertices))
    print("BODY_GROUPS", [vg.name for vg in body.vertex_groups])
    print("BODY_MATS", [m.name for m in body.data.materials])
for o in bpy.data.objects:
    if o.type == 'MESH' and o.name not in ("Body",) and ("Armor" in o.name or "Helmet" in o.name or "Pauldron" in o.name or "Plate" in o.name or "Bracer" in o.name):
        print("GARMENT", o.name, "verts=", len(o.data.vertices), "mats=", [m.name for m in o.data.materials])
