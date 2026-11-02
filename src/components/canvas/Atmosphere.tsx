import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { atmosphereFrag, atmosphereVert } from "@/shaders/atmosphereShader";

/** Volumetric-feel atmosphere shell rendered on the inside of a large sphere. */
export function Atmosphere() {
  const material = useRef<THREE.ShaderMaterial>(null);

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

  useFrame((_, dt) => {
    if (material.current) material.current.uniforms.uTime.value += dt;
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
