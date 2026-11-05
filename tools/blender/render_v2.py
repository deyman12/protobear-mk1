import os, math
import bpy
from mathutils import Vector
OUT = os.path.abspath("assets3d/v2")
sc = bpy.context.scene
sc.render.engine = 'BLENDER_WORKBENCH'
sc.display.shading.light = 'STUDIO'
sc.display.shading.color_type = 'MATERIAL'
sc.render.resolution_x = 720
sc.render.resolution_y = 900
for name, rot in (("front", 90), ("threeq", 55)):
    cam_data = bpy.data.cameras.new("cam")
    cam_data.lens = 60
    cam = bpy.data.objects.new("cam_" + name, cam_data)
    sc.collection.objects.link(cam)
    a = math.radians(rot)
    dist = 4.0
    cam.location = (math.cos(a) * dist, math.sin(a) * dist, 1.3)
    direction = Vector((0, 0, 1.0)) - cam.location
    cam.rotation_euler = direction.to_track_quat('-Z', 'Y').to_euler()
    sc.camera = cam
    sc.render.filepath = os.path.join(OUT, "previews", "garmed_warbear_" + name + ".png")
    bpy.ops.render.render(write_still=True)
print("RENDER-OK")
