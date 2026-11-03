import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { atmosphereFrag, atmosphereVert } from "@/shaders/atmosphereShader";
import { useEnvironmentSelection } from "@/state/showcase";

/** Volumetric-feel atmosphere shell rendered on the inside of a large sphere. */
export function Atmosphere() {
  const material = useRef<THREE.ShaderMaterial>(null);
  const env = useEnvironmentSelection();

  const uniforms = useMemo(
    () => ({
      uColorCyan: { value: new THREE.Color("#3ef0ff") },
      uColorAmber: { value: new THREE.Color("#ffb347") },
      uHorizon: { value: new THREE.Color("#0b1620") },
      uIntensity: { value: 0.55 },
      uTime: { value: 0 },
    }),
    []
  );

  // damp shader colors toward the active environment
  const targets = useMemo(
    () => ({
      cyan: new THREE.Color(env.atmosphere.cyan),
      amber: new THREE.Color(env.atmosphere.amber),
      horizon: new THREE.Color(env.atmosphere.horizon),
      intensity: env.atmosphere.intensity,
    }),
    [env]
  );

  useFrame((_, dt) => {
    if (!material.current) return;
    const u = material.current.uniforms;
    u.uTime.value += dt;
    const k = Math.min(1, dt * 2.2);
    (u.uColorCyan.value as THREE.Color).lerp(targets.cyan, k);
    (u.uColorAmber.value as THREE.Color).lerp(targets.amber, k);
    (u.uHorizon.value as THREE.Color).lerp(targets.horizon, k);
    u.uIntensity.value += (targets.intensity - u.uIntensity.value) * k;
  });

  return (
    <mesh scale={40}>
      <sphereGeometry args={[1, 48, 32]} />
      <shaderMaterial
        ref={material}
        args={[{
          uniforms,
          vertexShader: atmosphereVert,
          fragmentShader: atmosphereFrag,
          side: THREE.BackSide,
          transparent: true,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
        }]}
      />
    </mesh>
  );
}
