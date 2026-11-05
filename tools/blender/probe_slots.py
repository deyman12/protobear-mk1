import bpy
for name in ["ChestArmor", "Helmet"]:
    o = bpy.data.objects.get(name)
    if o:
        mats = [(i, m.name if m else None) for i, m in enumerate(o.data.materials)]
        idx = sorted(set(p.material_index for p in o.data.polygons))
        print("SLOT", o.name, "slots=", mats, "face_indices=", idx[:6])
