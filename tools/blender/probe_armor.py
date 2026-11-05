import bpy
for name in ["ChestArmor", "BellyArmor", "PauldronL", "PauldronR", "BracerR", "ThighPlateL", "ThighPlateR", "ChestStripe"]:
    o = bpy.data.objects.get(name)
    if o:
        inview = o.name in bpy.context.view_layer.objects
        print("ARMOR", o.name, "in_view_layer:", inview, "loc:", tuple(round(v, 2) for v in o.location), "visible:", not o.hide_render and o.visible_get())
    else:
        print("ARMOR", name, "MISSING")
