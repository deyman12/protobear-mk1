import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { particleFrag, particleVert } from "@/shaders/particleShader";
import type { Quality } from "@/hooks/useAdaptiveQuality";
import { useEnvironmentSelection } from "@/state/showcase";

const COUNT_BY_QUALITY = { low: 900, medium: 2400, high: 4200 } as const;

export function ParticleField({ quality, reduced }: { quality: Quality; reduced: boolean }) {
  const points = useRef<THREE.Points>(null);
  const material = useRef<THREE.ShaderMaterial>(null);
  const env = useEnvironmentSelection();

  // damp shader colors toward the active environment (uColorCyan = primary,
  // uColorAmber = secondary — GLSL names kept for stability)
  const targets = useMemo(
    () => ({
      primary: new THREE.Color(env.particles.primary),
      secondary: new THREE.Color(env.particles.secondary),
    }),
    [env]
  );

  const { geometry, uniforms } = useMemo(() => {
    const count = COUNT_BY_QUALITY[quality];
    const positions = new Float32Array(count * 3);
    const scales = new Float32Array(count);
    const seeds = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 34;
      positions[i * 3 + 1] = (Math.random() - 0.2) * 16;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 34;
      scales[i] = 0.4 + Math.random() * 1.4;
      seeds[i] = Math.random();
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    geo.setAttribute("aScale", new THREE.BufferAttribute(scales, 1));
    geo.setAttribute("aSeed", new THREE.BufferAttribute(seeds, 1));

    return {
      geometry: geo,
      uniforms: {
        uTime: { value: 0 },
        uPixelRatio: { value: Math.min(window.devicePixelRatio, 2) },
        uSize: { value: 42 },
        uMode: { value: env.vfxMode },
        uColorCyan: { value: new THREE.Color("#3ef0ff") },
        uColorAmber: { value: new THREE.Color("#ffb347") },
      },
    };
  }, [quality, env]);

  useFrame((_, dt) => {
    if (reduced || !material.current) return;
    const u = material.current.uniforms;
    u.uTime.value += dt;
    u.uMode.value = env.vfxMode;
    const k = Math.min(1, dt * 2.2);
    (u.uColorCyan.value as THREE.Color).lerp(targets.primary, k);
    (u.uColorAmber.value as THREE.Color).lerp(targets.secondary, k);
    if (points.current) points.current.rotation.y += dt * 0.012;
  });

  // dispose geometry on unmount / quality change (primitive attachment means
  // the reconciler will not dispose it for us)
  useEffect(() => () => geometry.dispose(), [geometry]);

  return (
    <points ref={points} frustumCulled={false}>
      <primitive object={geometry} attach="geometry" />
      <shaderMaterial
        ref={material}
        args={[{
          uniforms,
          vertexShader: particleVert,
          fragmentShader: particleFrag,
          transparent: true,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
        }]}
      />
    </points>
  );
}
