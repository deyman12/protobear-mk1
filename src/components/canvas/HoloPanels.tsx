import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { Float, RoundedBox } from "@react-three/drei";
import * as THREE from "three";
import type { Quality } from "@/hooks/useAdaptiveQuality";

interface PanelDef { pos: [number, number, number]; rot: [number, number, number]; color: string; scale: number }

/** Floating holographic interface panels orbiting the mascot. */
export function HoloPanels({ quality }: { quality: Quality }) {
  const group = useRef<THREE.Group>(null);

  const panels = useMemo<PanelDef[]>(() => {
    const base: PanelDef[] = [
      { pos: [-3, 1.8, -1.5], rot: [0, 0.6, 0], color: "#3ef0ff", scale: 1 },
      { pos: [3.2, 2.2, -2], rot: [0, -0.7, 0], color: "#ffb347", scale: 1 },
      { pos: [-2.6, 3.4, 0.5], rot: [0, 0.4, 0.1], color: "#3ef0ff", scale: 0.8 },
      { pos: [2.4, 4.1, 1.2], rot: [0, -0.3, -0.08], color: "#3ef0ff", scale: 0.9 },
    ];
    return quality === "low" ? base.slice(0, 2) : base;
  }, [quality]);

  useFrame((_, dt) => {
    if (group.current) group.current.rotation.y += dt * 0.05;
  });

  return (
    <group ref={group}>
      {panels.map((p, i) => (
        <Float key={i} speed={1.4} rotationIntensity={0.3} floatIntensity={0.6}>
          <group position={p.pos} rotation={p.rot} scale={p.scale}>
            <RoundedBox args={[1.5, 1, 0.04]} radius={0.06} smoothness={4}>
              <meshStandardMaterial
                color={p.color}
                emissive={p.color}
                emissiveIntensity={0.35}
                transparent
                opacity={0.28}
                metalness={0.4}
                roughness={0.3}
              />
            </RoundedBox>
            {/* fake data bars */}
            <mesh position={[-0.45, 0.1, 0.03]}>
              <boxGeometry args={[0.5, 0.06, 0.01]} />
              <meshBasicMaterial color={p.color} transparent opacity={0.8} />
            </mesh>
            <mesh position={[-0.3, -0.1, 0.03]}>
              <boxGeometry args={[0.8, 0.06, 0.01]} />
              <meshBasicMaterial color={p.color} transparent opacity={0.6} />
            </mesh>
            <mesh position={[0.2, -0.3, 0.03]}>
              <boxGeometry args={[0.5, 0.06, 0.01]} />
              <meshBasicMaterial color={p.color} transparent opacity={0.4} />
            </mesh>
          </group>
        </Float>
      ))}
    </group>
  );
}
