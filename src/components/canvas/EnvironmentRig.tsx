import { useEffect, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { useEnvironmentSelection } from "@/state/showcase";

/**
 * Damps scene.background and scene.fog toward the active environment.
 * The declarative <color>/<fog> in Experience.tsx provide the initial values;
 * from then on this rig owns them.
 */
export function EnvironmentRig() {
  const env = useEnvironmentSelection();
  const scene = useThree((s) => s.scene);
  const targets = useRef({
    bg: new THREE.Color(env.background),
    fog: new THREE.Color(env.fog.color),
    near: env.fog.near,
    far: env.fog.far,
  });

  useEffect(() => {
    targets.current = {
      bg: new THREE.Color(env.background),
      fog: new THREE.Color(env.fog.color),
      near: env.fog.near,
      far: env.fog.far,
    };
  }, [env]);

  useFrame((_, dt) => {
    const k = Math.min(1, dt * 2.2);
    if (scene.background instanceof THREE.Color) {
      scene.background.lerp(targets.current.bg, k);
    }
    if (scene.fog instanceof THREE.Fog) {
      scene.fog.color.lerp(targets.current.fog, k);
      scene.fog.near += (targets.current.near - scene.fog.near) * k;
      scene.fog.far += (targets.current.far - scene.fog.far) * k;
    }
  });

  return null;
}
