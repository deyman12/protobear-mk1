import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import type { Quality } from "@/hooks/useAdaptiveQuality";

const COUNT_BY_QUALITY = { low: 8, medium: 18, high: 30 } as const;

/** Instanced floating digital debris — satisfies the instancing requirement. */
export function DebrisField({ quality, reduced }: { quality: Quality; reduced: boolean }) {
  const mesh = useRef<THREE.InstancedMesh>(null);
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const seeds = useMemo(() => {
    const n = COUNT_BY_QUALITY[quality];
    return Array.from({ length: n }, () => ({
      x: (Math.random() - 0.5) * 20,
      y: Math.random() * 9 - 2,
      z: (Math.random() - 0.5) * 18,
      rot: Math.random() * Math.PI,
      speed: 0.2 + Math.random() * 0.5,
      scale: 0.18 + Math.random() * 0.5,
    }));
  }, [quality]);

  useFrame((_, dt) => {
    if (reduced || !mesh.current) return;
    seeds.forEach((s, i) => {
      s.y += s.speed * dt;
      s.rot += dt;
      if (s.y > 8) s.y = -3;
      dummy.position.set(s.x, s.y, s.z);
      dummy.rotation.set(s.rot, s.rot * 0.7, s.rot * 0.3);
      dummy.scale.setScalar(s.scale);
      dummy.updateMatrix();
      mesh.current!.setMatrixAt(i, dummy.matrix);
    });
    mesh.current.instanceMatrix.needsUpdate = true;
  });

  return (
    <instancedMesh
      ref={mesh}
      args={[undefined, undefined, COUNT_BY_QUALITY[quality]]}
      frustumCulled={false}
      castShadow={false}
    >
      <tetrahedronGeometry args={[1, 0]} />
      <meshStandardMaterial color="#2b3a4a" emissive="#0e2a33" emissiveIntensity={0.4} metalness={0.6} roughness={0.35} flatShading />
    </instancedMesh>
  );
}
