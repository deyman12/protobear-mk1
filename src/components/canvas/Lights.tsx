import { useEffect, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import type { Quality } from "@/hooks/useAdaptiveQuality";
import { useEnvironmentSelection } from "@/state/showcase";

/**
 * Scene lighting. Colors and intensities damp toward the active environment;
 * the amber key keeps its signature breathing on top of the target intensity.
 */
export function Lights({ quality, reduced }: { quality: Quality; reduced: boolean }) {
  const env = useEnvironmentSelection();
  const keyRef = useRef<THREE.DirectionalLight>(null);
  const p1Ref = useRef<THREE.PointLight>(null);
  const p2Ref = useRef<THREE.PointLight>(null);
  const ambientRef = useRef<THREE.AmbientLight>(null);
  const hemiRef = useRef<THREE.HemisphereLight>(null);
  const rectRef = useRef<THREE.RectAreaLight>(null);
  const pulse = useRef(0);

  useEffect(() => {
    // seed colors immediately on switch — intensities ease in useFrame
    keyRef.current?.color.set(env.key.color);
    p1Ref.current?.color.set(env.points[0].color);
    p2Ref.current?.color.set(env.points[1].color);
    ambientRef.current?.color.set(env.ambient.color);
    hemiRef.current?.color.set(env.hemi.sky);
    hemiRef.current?.groundColor.set(env.hemi.ground);
    rectRef.current?.color.set(env.rect.color);
  }, [env]);

  useFrame((_, dt) => {
    const k = Math.min(1, dt * 2.2);
    pulse.current += dt;
    const breathe = reduced ? 0 : Math.sin(pulse.current * 0.7) * 0.18 * dt;

    if (keyRef.current) {
      keyRef.current.intensity += (env.key.intensity - keyRef.current.intensity) * k;
      keyRef.current.intensity += breathe;
    }
    if (p1Ref.current) p1Ref.current.intensity += (env.points[0].intensity - p1Ref.current.intensity) * k;
    if (p2Ref.current) p2Ref.current.intensity += (env.points[1].intensity - p2Ref.current.intensity) * k;
    if (ambientRef.current) ambientRef.current.intensity += (env.ambient.intensity - ambientRef.current.intensity) * k;
    if (hemiRef.current) hemiRef.current.intensity += (env.hemi.intensity - hemiRef.current.intensity) * k;
    if (rectRef.current) rectRef.current.intensity += (env.rect.intensity - rectRef.current.intensity) * k;
  });

  return (
    <>
      <ambientLight ref={ambientRef} intensity={0.18} color={env.ambient.color} />
      <hemisphereLight ref={hemiRef} intensity={0.14} color={env.hemi.sky} groundColor={env.hemi.ground} />

      <directionalLight
        ref={keyRef}
        position={[5, 7, 4]}
        intensity={env.key.intensity}
        color={env.key.color}
        castShadow={quality !== "low"}
        shadow-mapSize={[1024, 1024]}
        shadow-camera-near={1}
        shadow-camera-far={30}
        shadow-bias={-0.0004}
      />

      <pointLight ref={p1Ref} position={env.points[0].position} intensity={env.points[0].intensity} color={env.points[0].color} distance={26} decay={2} />
      <pointLight ref={p2Ref} position={env.points[1].position} intensity={env.points[1].intensity} color={env.points[1].color} distance={20} decay={2} />

      {/* under-glow from the holodeck floor */}
      <rectAreaLight ref={rectRef} width={9} height={9} intensity={env.rect.intensity} color={env.rect.color} position={[0, -0.4, 0]} rotation={[-Math.PI / 2, 0, 0]} />
    </>
  );
}
