import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import type { Quality } from "@/hooks/useAdaptiveQuality";
import { useEnvironmentSelection } from "@/state/showcase";

/**
 * Per-environment set dressing — the geometry that gives each theme an
 * identity beyond a color swap. Mounted only for the active environment
 * (switching unmounts and disposes the previous set).
 *
 * All sets sit behind/around the character, use few meshes gated by quality,
 * and animate without per-frame allocations.
 */

function IceShards({ reduced, quality }: { reduced: boolean; quality: Quality }) {
  const group = useRef<THREE.Group>(null);
  const env = useEnvironmentSelection();
  const count = quality === "low" ? 5 : 10;
  const shards = useMemo(
    () =>
      Array.from({ length: count }, (_, i) => ({
        x: Math.cos((i / count) * Math.PI * 2) * (5.5 + (i % 3) * 1.4),
        z: Math.sin((i / count) * Math.PI * 2) * (5.5 + (i % 3) * 1.4) - 2,
        h: 0.7 + ((i * 37) % 10) / 8,
        r: 0.16 + ((i * 13) % 7) / 40,
        ph: (i * 61) % 7,
      })),
    [count]
  );

  useFrame((state) => {
    if (reduced || !group.current) return;
    group.current.children.forEach((child, i) => {
      child.position.y = 0.2 + Math.sin(state.clock.elapsedTime * 0.6 + shards[i].ph) * 0.22;
      child.rotation.y = (i % 2 === 0 ? 1 : -1) * state.clock.elapsedTime * 0.08;
    });
  });

  return (
    <group ref={group}>
      {shards.map((s, i) => (
        <mesh key={i} position={[s.x, 0.2, s.z]} rotation={[0, i, 0]}>
          <coneGeometry args={[s.r, s.h, 5]} />
          <meshStandardMaterial
            color={env.ground.disc}
            emissive={env.ground.ring}
            emissiveIntensity={0.35}
            metalness={0.3}
            roughness={0.25}
            flatShading
          />
        </mesh>
      ))}
    </group>
  );
}

function ShadowArcs({ reduced }: { reduced: boolean }) {
  const group = useRef<THREE.Group>(null);
  const env = useEnvironmentSelection();

  useFrame((_, dt) => {
    if (reduced || !group.current) return;
    group.current.children.forEach((child, i) => {
      child.rotation.z += dt * 0.1 * (i % 2 === 0 ? 1 : -1);
      child.rotation.y += dt * 0.05;
    });
  });

  return (
    <group ref={group}>
      {[5.4, 6.6, 7.8].map((r, i) => (
        <mesh key={r} position={[0, 1.4 + i * 0.5, -3]} rotation={[0.4 * i, 0.3 * i, 0]}>
          <torusGeometry args={[r, 0.02 + i * 0.008, 8, 64, Math.PI * 0.7]} />
          <meshStandardMaterial
            color={env.debris.color}
            emissive={env.ground.ring}
            emissiveIntensity={0.5}
            metalness={0.5}
            roughness={0.4}
          />
        </mesh>
      ))}
    </group>
  );
}

function ForgePillars({ reduced, quality }: { reduced: boolean; quality: Quality }) {
  const env = useEnvironmentSelection();
  const glows = useRef<THREE.MeshBasicMaterial>(null);
  const count = quality === "low" ? 4 : 7;
  const pillars = useMemo(
    () =>
      Array.from({ length: count }, (_, i) => ({
        x: Math.cos((i / count) * Math.PI * 2 + 0.4) * (6.5 + (i % 2) * 1.8),
        z: Math.sin((i / count) * Math.PI * 2 + 0.4) * (6.5 + (i % 2) * 1.8) - 2,
        h: 2.6 + ((i * 29) % 10) / 6,
        ph: (i * 53) % 7,
      })),
    [count]
  );

  useFrame((state) => {
    if (reduced || !glows.current) return;
    // forge windows flicker at their own rhythms
    glows.current.opacity = 0.55 + Math.sin(state.clock.elapsedTime * 3.1) * 0.18;
  });

  return (
    <group>
      {pillars.map((p, i) => (
        <group key={i} position={[p.x, 0, p.z]}>
          <mesh position={[0, p.h / 2, 0]}>
            <boxGeometry args={[0.55, p.h, 0.55]} />
            <meshStandardMaterial
              color={env.debris.color}
              emissive={env.debris.emissive}
              emissiveIntensity={0.25}
              metalness={0.6}
              roughness={0.5}
            />
          </mesh>
          <mesh position={[0, p.h * 0.55, 0.29]}>
            <boxGeometry args={[0.3, 0.08, 0.02]} />
            <meshBasicMaterial ref={i === 0 ? glows : undefined} color={env.ground.ring} transparent opacity={0.6} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

function HangarDecor({ reduced, quality }: { reduced: boolean; quality: Quality }) {
  const env = useEnvironmentSelection();
  const count = quality === "low" ? 6 : quality === "medium" ? 10 : 14;
  const towers = useMemo(
    () =>
      Array.from({ length: count }, (_, i) => ({
        x: -20 + (i / (count - 1)) * 40 + Math.sin(i * 3.7) * 2.5,
        z: -16 - Math.random() * 8,
        w: 1.4 + ((i * 17) % 10) / 6,
        h: 3 + ((i * 29) % 12) / 2.4,
      })),
    [count]
  );
  const winMat = useRef<THREE.MeshBasicMaterial>(null);
  useFrame((state) => {
    if (reduced || !winMat.current) return;
    winMat.current.opacity = 0.5 + Math.sin(state.clock.elapsedTime * 2.2) * 0.2;
  });
  return (
    <group>
      {/* presentation platform under the sentinel */}
      <mesh position={[0, -0.68, 0.1]}>
        <cylinderGeometry args={[2.6, 2.9, 0.18, 40]} />
        <meshStandardMaterial color={env.ground.disc} metalness={0.55} roughness={0.5} />
      </mesh>
      <mesh position={[0, -0.58, 0.1]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[2.35, 2.62, 40]} />
        <meshBasicMaterial color={env.ground.ring} transparent opacity={0.4} side={THREE.DoubleSide} />
      </mesh>
      {/* distant server towers with lit windows */}
      {towers.map((t, i) => (
        <group key={i} position={[t.x, 0, t.z]}>
          <mesh position={[0, t.h / 2, 0]}>
            <boxGeometry args={[t.w, t.h, t.w]} />
            <meshStandardMaterial color="#1a1e26" metalness={0.35} roughness={0.65} />
          </mesh>
          {i % 2 === 0 && (
            <mesh position={[0, t.h * 0.62, t.w / 2 + 0.02]}>
              <planeGeometry args={[t.w * 0.55, t.h * 0.5]} />
              <meshBasicMaterial ref={i === 0 ? winMat : undefined} color={env.ground.ring} transparent opacity={0.5} />
            </mesh>
          )}
        </group>
      ))}
      {/* arch gate framing the sentinel */}
      <mesh position={[0, 3.4, -4.5]}>
        <torusGeometry args={[2.3, 0.09, 10, 40, Math.PI]} />
        <meshStandardMaterial color={env.ground.ring} emissive={env.ground.ring} emissiveIntensity={0.55} metalness={0.5} roughness={0.4} />
      </mesh>
    </group>
  );
}

export function EnvironmentDecor({ reduced, quality }: { reduced: boolean; quality: Quality }) {
  const env = useEnvironmentSelection();
  if (!env.decor) {
    return <HangarDecor reduced={reduced} quality={quality} />;
  }
  switch (env.decor) {
    case "ice-shards":
      return <IceShards reduced={reduced} quality={quality} />;
    case "shadow-arcs":
      return <ShadowArcs reduced={reduced} />;
    case "forge-pillars":
      return <ForgePillars reduced={reduced} quality={quality} />;
    default:
      return null;
  }
}
