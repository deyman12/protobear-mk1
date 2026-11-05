import bpy
for name in ["chest", "belly", "ChestArmor", "BellyArmor", "PauldronL", "shL"]:
    o = bpy.data.objects.get(name)
    if o:
        d = o.dimensions
        mw = o.matrix_world
        # world-space bounding box corners
        from mathutils import Vector
        corners = [mw @ Vector(c) for c in o.bound_box]
        xs = [c.x for c in corners]; zs = [c.z for c in corners]; ys = [c.y for c in corners]
        print(f"DIMS {name:12s} dims=({d.x:.2f},{d.y:.2f},{d.z:.2f}) worldZ=[{min(zs):.2f},{max(zs):.2f}] worldX=[{min(xs):.2f},{max(xs):.2f}] worldY=[{min(ys):.2f},{max(ys):.2f}]")
