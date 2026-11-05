import bpy
print("MATS_IN_FILE", [m.name for m in bpy.data.materials])
armor = bpy.data.materials.get("armor")
if not armor:
    armor = bpy.data.materials.new("armor")
    armor.use_nodes = True
    for node in armor.node_tree.nodes:
        if node.type == 'BSDF_PRINCIPLED':
            node.inputs["Roughness"].default_value = 0.38
            node.inputs["Metallic"].default_value = 0.75
    armor.diffuse_color = (0.21, 0.25, 0.30, 1.0)
print("ARMOR_FOUND", armor is not None)
count = 0
for name in ["ChestArmor", "Helmet", "PauldronL", "PauldronR", "BracerR", "ThighPlateL", "ThighPlateR"]:
    o = bpy.data.objects.get(name)
    if o:
        o.data.materials.clear()
        if armor:
            o.data.materials.append(armor)
        count += 1
bpy.ops.wm.save_as_mainfile(filepath=bpy.data.filepath)
print("ASSIGNED", count)
