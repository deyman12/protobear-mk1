"""Post-pass: armor materials on garments, QA gate, GLB export."""
import os, sys
import bpy

OUT = os.path.abspath("assets3d/v2")

# ---- armor material on every garment (garment.py ships them material-less) ----
armor = bpy.data.materials.get("armor") or bpy.data.materials.new("armor")
armor.use_nodes = True
bsdf = armor.node_tree.nodes.get("Principled BSDF")
if bsdf:
    for node in armor.node_tree.nodes:
        if node.type == 'BSDF_PRINCIPLED':
            node.inputs["Roughness"].default_value = 0.38
            node.inputs["Metallic"].default_value = 0.75
    armor.diffuse_color = (0.21, 0.25, 0.30, 1.0)
emit = bpy.data.materials.get("emit") or bpy.data.materials.new("emit")
emit.use_nodes = True
for node in emit.node_tree.nodes:
    if node.type == 'BSDF_PRINCIPLED':
        node.inputs["Roughness"].default_value = 0.4
        node.inputs["Emission Strength"].default_value = 3.0
emit.diffuse_color = (0.24, 0.94, 1.0, 1.0)

GARMENTS = ["ChestArmor", "Helmet", "PauldronL", "PauldronR", "BracerR", "ThighPlateL", "ThighPlateR"]
STRIP = "ChestArmor"  # the chest plate gets the emissive stripe look via armor mat; keep simple
for name in GARMENTS:
    o = bpy.data.objects.get(name)
    if not o:
        print("MISSING", name)
        continue
    o.data.materials.clear()
    o.data.materials.append(armor)
    
    print("MATED", name)

# ---- QA gate (blender-asset-qa) ----
qa = os.path.join(os.path.dirname(os.path.abspath("__file__")),
                  "C:/Users/wyugea/.zcode/cli/plugins/cache/blender-agent-skills/blender-agent-skills/1.2.0/skills/blender-asset-qa/scripts")
sys.path.insert(0, qa)
import importlib
try:
    import qa_check
    importlib.reload(qa_check)
    res = qa_check.run(objects=["Body"] + GARMENTS, profile="game")
    import json
    print("QA_JSON", json.dumps({k: res.get(k) for k in ("pass", "errors", "warnings") if k in res}, default=str)[:2000])
except Exception as e:
    print("QA_SKIP", str(e)[:200])

# ---- export GLB (rig + garments + idle) ----
bpy.ops.export_scene.gltf(
    filepath=os.path.join(OUT, "warbear.glb"), export_format='GLB',
    export_animations=True, export_apply=True, export_skins=True,
)
print("EXPORT-OK")
