"""Pipeline self-test: verifies every capability the production pipeline needs.
Run: blender.exe --background --python selftest.py -- --out <dir>
Prints PASS/FAIL per check; exit code 0 only when all pass."""
import sys, os
import bpy

OUT = "/tmp"
argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
if "--out" in argv:
    OUT = argv[argv.index("--out") + 1]
os.makedirs(OUT, exist_ok=True)

results = []
def check(name, fn):
    try:
        fn()
        results.append((name, True, ""))
    except Exception as e:
        results.append((name, False, str(e)))

def py_api():
    assert bpy.app.version >= (5, 2, 0), f"version {bpy.app.version}"
    # mesh + modifier + material + armature + action APIs
    me = bpy.data.meshes.new("t")
    import bmesh
    bm = bmesh.new(); bm.verts.new((0,0,0)); bm.verts.new((1,0,0)); bm.verts.new((0,1,0))
    bm.faces.new(bm.verts[:]); bm.to_mesh(me); bm.free()
    o = bpy.data.objects.new("t", me); bpy.context.scene.collection.objects.link(o)
    mod = o.modifiers.new("sub", 'SUBSURF'); mod.levels = 1
    mat = bpy.data.materials.new("m"); mat.use_nodes = True
    me.materials.append(mat)
    arm = bpy.data.armatures.new("a"); ao = bpy.data.objects.new("a", arm)
    bpy.context.scene.collection.objects.link(ao)
    act = bpy.data.actions.new("act")

def glb_export():
    bpy.ops.export_scene.gltf(filepath=os.path.join(OUT, "selftest.glb"), export_format='GLB')

def render_preview():
    sc = bpy.context.scene
    sc.render.engine = 'BLENDER_WORKBENCH'
    sc.render.resolution_x = 640; sc.render.resolution_y = 480
    sc.render.filepath = os.path.join(OUT, "selftest.png")
    bpy.ops.render.render(write_still=True)

def save_blend():
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(OUT, "selftest.blend"))

check("python-api+bmesh+modifiers+armature", py_api)
check("glb-export", glb_export)
check("render-preview", render_preview)
check("save-blend", save_blend)

fails = [r for r in results if not r[1]]
for name, ok, err in results:
    print(f"[{'PASS' if ok else 'FAIL'}] {name}" + (f" — {err}" if err else ""))
print(f"SELFTEST {'ALL-PASS' if not fails else 'HAS-FAILURES'}")
sys.exit(1 if fails else 0)
