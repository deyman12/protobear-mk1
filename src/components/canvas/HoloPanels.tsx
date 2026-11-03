import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { Float, RoundedBox } from "@react-three/drei";
import * as THREE from "three";
import type { Quality } from "@/hooks/useAdaptiveQuality";
import { useEnvironmentSelection } from "@/state/showcase";

interface PanelDef { pos: [number, number, number]; rot: [number, number, number]; color: string; scale: number }

/** Floating holographic interface panels orbiting the mascot. */
export function HoloPanels({ quality }: { quality: Quality }) {
  const group = useRef<THREE.Group>(null);
  const env = useEnvironmentSelection();

  const panels = useMemo<PanelDef[]>(() => {
    // pushed wide + high so they frame the scene instead of drifting behind
    // DOM cards (audit 02: readability of mission/arcade cards)
    const base: PanelDef[] = [
      { pos: [-4.6, 2.9, -2.2], rot: [0, 0.6, 0], color: env.holo.primary, scale: 1 },
      { pos: [4.7, 3.3, -2.6], rot: [0, -0.7, 0], color: env.holo.secondary, scale: 1 },
      { pos: [-4.1, 4.6, 0.2], rot: [0, 0.4, 0.1], color: env.holo.primary, scale: 0.8 },
      { pos: [4.0, 5.3, 0.9], rot: [0, -0.3, -0.08], color: env.holo.primary, scale: 0.9 },
    ];
    return quality === "low" ? base.slice(0, 2) : base;
  }, [quality, env]);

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
