"""Export a v3 variant GLB: blender -b blend.blend -P export_v3.py -- --variant warbear"""
import sys, os
import bpy

ARGS = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
def arg(name, default=None):
    return ARGS[ARGS.index(name) + 1] if name in ARGS else default

VARIANT = arg("--variant", "warbear")
# runtime GLBs live in src/assets/models — export there by default so the
# repository never carries a second byte-identical copy (audit GIT-002)
OUT = os.path.abspath(arg("--out", "src/assets/models"))
os.makedirs(OUT, exist_ok=True)
bpy.ops.export_scene.gltf(
    filepath=os.path.join(OUT, f"{VARIANT}.glb"), export_format='GLB',
    export_animations=True, export_apply=True, export_skins=True,
)
print(f"EXPORT-OK {VARIANT}")
