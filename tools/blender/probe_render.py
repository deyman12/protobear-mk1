import os, math
import bpy
from mathutils import Vector
sc = bpy.context.scene
sc.render.engine = 'BLENDER_WORKBENCH'
sc.display.shading.light = 'STUDIO'
sc.display.shading.color_type = 'MATERIAL'
sc.render.resolution_x = 720
sc.render.resolution_y = 900
# hide everything except the armor shells
for o in bpy.data.objects:
    o.hide_render = o.name not in ("ChestArmor", "BellyArmor", "PauldronL", "PauldronR", "BracerR", "ThighPlateL", "ThighPlateR", "ChestStripe")
cam_data = bpy.data.cameras.new("cam")
cam_data.lens = 60
cam = bpy.data.objects.new("cam", cam_data)
sc.collection.objects.link(cam)
cam.location = (math.cos(math.radians(55)) * 3.4, math.sin(math.radians(55)) * 3.4, 1.3)
direction = Vector((0, 0, 1.0)) - cam.location
cam.rotation_euler = direction.to_track_quat('-Z', 'Y').to_euler()
sc.camera = cam
sc.render.filepath = os.path.abspath("assets3d/v3/previews/armor_only.png")
bpy.ops.render.render(write_still=True)
# restore
for o in bpy.data.objects:
    o.hide_render = False
print("PROBE-RENDER-OK")
