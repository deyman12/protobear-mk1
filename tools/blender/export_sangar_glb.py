# Export one themed Sangar bear as a runtime GLB.
# Usage: blender -b -noaudio --python export_sangar_glb.py -- <theme>
# - builds the bear via build_sangar.py with the SET/LIGHTS/RENDER tail stripped
# - rotates 180 deg about Z so the face points +Y in Blender, matching the
#   repo pipeline's export convention (app turns it to face the camera)
# - scales so total height is 2.0 (the repo models stand ~1.9-2.0)
import bpy, sys
from mathutils import Matrix, Vector

theme = sys.argv[sys.argv.index("--") + 1]
sys.argv = ["build_themed.py", "--", theme]

import os
src = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "build_sangar.py")).read()
cut = src.index("# ================= SET")
exec(compile(src[:cut], "build_themed.py", "exec"), {"__name__": "__main__"})

# world bbox of the bear parts
mins = Vector((1e9, 1e9, 1e9)); maxs = Vector((-1e9, -1e9, -1e9))
for o in bpy.context.scene.objects:
    if o.type == 'MESH':
        for c in o.bound_box:
            w = o.matrix_world @ Vector(c)
            mins = Vector(map(min, mins, w)); maxs = Vector(map(max, maxs, w))
height = maxs.z - mins.z
s = 2.0 / height
print(f"theme={theme} raw height={height:.3f} scale={s:.4f} zmin={mins.z:.3f}")

M = Matrix.Rotation(3.141592653589793, 4, 'Z') @ Matrix.Diagonal((s, s, s, 1.0))
for o in bpy.context.scene.objects:
    o.matrix_world = M @ o.matrix_world

out = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "src", "assets", "models", f"{theme}-sangar.glb")
bpy.ops.export_scene.gltf(filepath=out, export_format='GLB', export_apply=True)
print("EXPORTED:", out)
