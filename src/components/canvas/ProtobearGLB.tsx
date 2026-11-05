import { Suspense, useEffect, useMemo, useRef } from "react";
import { useGLTF, useAnimations } from "@react-three/drei";
import * as THREE from "three";
import { clone as skeletonClone } from "three/examples/jsm/utils/SkeletonUtils.js";
import type { CharacterDefinition } from "@/content/characters";
import warbearUrl from "@/assets/models/warbear.glb";
import frostUrl from "@/assets/models/frost.glb";
import shadowUrl from "@/assets/models/shadow.glb";
import titanUrl from "@/assets/models/titan.glb";

/**
 * The authored MK1 — a rigged, skinned GLB from the Blender character
 * pipeline (tools/blender/build_bear.py) with a baked idle animation,
 * replacing the procedural primitive build in the scenes. The procedural
 * bear remains the fallback while the model streams (and lives on as the
 * MK0 hologram concept).
 */

const URLS: Record<string, string> = {
  warbear: warbearUrl,
  frost: frostUrl,
  shadow: shadowUrl,
  titan: titanUrl,
};

function GLBInstance({ url, reduced, emissive }: { url: string; reduced: boolean; emissive: string }) {
  // skeleton-safe clone so the backdrop and the Archive can mount instances
  const { scene } = useGLTF(url);
  const cloned = useMemo(() => skeletonClone(scene), [scene]);
  const group = useRef<THREE.Group>(null);
  const { actions, names } = useAnimations(cloned.animations, group);

  useEffect(() => {
    const idle = names.find((n) => /idle/i.test(n)) ?? names[0];
    const action = idle ? actions[idle] : undefined;
    if (action) {
      action.reset().fadeIn(0.4).play();
      if (reduced) action.paused = true;
    }
    return () => {
      if (action) action.stop();
    };
  }, [actions, names, reduced]);

  // emissive armor accents follow the variant's identity color
  useEffect(() => {
    cloned.traverse((o) => {
      const mesh = o as THREE.Mesh;
      if (!mesh.isMesh) return;
      mesh.castShadow = false;
      mesh.receiveShadow = false;
      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      for (const m of mats) {
        const mat = m as THREE.MeshStandardMaterial;
        if (mat?.name?.toLowerCase().includes("emit")) {
          mat.emissive.setStyle(emissive);
          mat.color.setStyle(emissive);
        }
      }
    });
  }, [cloned, emissive]);

  return (
    <group ref={group}>
      <primitive object={cloned} />
    </group>
  );
}

export function ProtobearGLB({
  character,
  reduced,
}: {
  character: CharacterDefinition;
  reduced: boolean;
}) {
  const url = URLS[character.id] ?? URLS.warbear;
  // pipeline models stand ~1.9 m on z=0 — the same footprint as the
  // procedural build, so scene placement is unchanged. The authored face
  // points −Z after the glTF export; the scenes stage the operative on +Z,
  // so turn him around to face the camera.
  return (
    <group scale={character.scale ?? 1}>
      <group rotation-y={Math.PI}>
        <Suspense fallback={null}>
          <GLBInstance key={character.id} url={url} reduced={reduced} emissive={character.emissive} />
        </Suspense>
      </group>
    </group>
  );
}

// prewarm every variant's loader once
Object.values(URLS).forEach((u) => useGLTF.preload(u));
