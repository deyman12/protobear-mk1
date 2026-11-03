import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";

/**
 * Optional backdrop set dressing per CHANGE VIEW (right-click command):
 * - WARFRONT: parked tank silhouettes at the fog line + a jet that periodically
 *   crosses the sky.
 * - CITADEL SKYLINE: a walled palace-citadel with lit spires on the horizon.
 * All procedural primitives, quality-gated, mounted only for the active view.
 */

function Tanks() {
  const group = useRef<THREE.Group>(null);
  const tanks = [
    { x: -7.5, z: -9, rot: 0.3 },
    { x: -4.5, z: -12, rot: -0.2 },
    { x: 6.8, z: -10, rot: 0.1 },
  ];
  return (
    <group ref={group}>
      {tanks.map((t, i) => (
        <group key={i} position={[t.x, 0, t.z]} rotation={[0, t.rot, 0]}>
          {/* hull */}
          <mesh position={[0, 0.5, 0]}>
            <boxGeometry args={[2.4, 0.7, 1.3]} />
            <meshStandardMaterial color="#2e3238" metalness={0.55} roughness={0.55} />
          </mesh>
          {/* turret */}
          <mesh position={[0, 1.05, -0.1]}>
            <boxGeometry args={[1.2, 0.5, 0.9]} />
            <meshStandardMaterial color="#3a3f47" metalness={0.6} roughness={0.5} />
          </mesh>
          {/* barrel */}
          <mesh position={[0, 1.05, -0.85]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.07, 0.08, 1.3, 10]} />
            <meshStandardMaterial color="#23272d" metalness={0.7} roughness={0.4} />
          </mesh>
          {/* tracks */}
          {[-0.62, 0.62].map((x) => (
            <mesh key={x} position={[x, 0.28, 0]}>
              <boxGeometry args={[0.5, 0.55, 1.5]} />
              <meshStandardMaterial color="#181b20" roughness={0.8} />
            </mesh>
          ))}
          {/* amber running light */}
          <mesh position={[0, 1.35, 0.35]}>
            <boxGeometry args={[0.1, 0.06, 0.02]} />
            <meshStandardMaterial color="#ffb347" emissive="#ffb347" emissiveIntensity={0.8} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

function FlybyJet({ reduced }: { reduced: boolean }) {
  const jet = useRef<THREE.Group>(null);
  const t = useRef(8); // first flyby after a while

  useFrame((_, dt) => {
    if (reduced || !jet.current) return;
    t.current += dt;
    const cycle = 14;
    const p = (t.current % cycle) / cycle;
    const visible = p < 0.32;
    jet.current.visible = visible;
    if (!visible) return;
    const prog = p / 0.32;
    jet.current.position.set(-34 + prog * 68, 7.2 + Math.sin(prog * 6) * 0.5, -14);
    jet.current.rotation.z = -0.08;
    jet.current.rotation.y = 0;
  });

  return (
    <group ref={jet} visible={false}>
      {/* fuselage */}
      <mesh rotation={[0, 0, -Math.PI / 2]} position={[0, 0, 0]}>
        <coneGeometry args={[0.32, 2.6, 6]} />
        <meshStandardMaterial color="#3a4250" metalness={0.6} roughness={0.4} flatShading />
      </mesh>
      {/* delta wings */}
      <mesh position={[-0.5, 0, 0]} rotation={[Math.PI / 2, 0, Math.PI / 2]}>
        <coneGeometry args={[1.5, 1.4, 4]} />
        <meshStandardMaterial color="#333a45" metalness={0.55} roughness={0.45} flatShading />
      </mesh>
      {/* engine glow */}
      <mesh position={[-1.35, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
        <coneGeometry args={[0.18, 0.5, 8]} />
        <meshStandardMaterial color="#ffb347" emissive="#ffb347" emissiveIntensity={1.4} />
      </mesh>
    </group>
  );
}

function Citadel() {
  const towers = [
    { x: -9.5, z: -16, h: 5.5, w: 1.6 },
    { x: -6.5, z: -18, h: 7.5, w: 2.0 },
    { x: 0, z: -20, h: 9.5, w: 2.6 },
    { x: 6.5, z: -18, h: 7.0, w: 2.0 },
    { x: 9.5, z: -16, h: 5.0, w: 1.6 },
  ];
  return (
    <group>
      {/* wall */}
      <mesh position={[0, 1.1, -15]}>
        <boxGeometry args={[26, 2.2, 0.8]} />
        <meshStandardMaterial color="#23262e" metalness={0.4} roughness={0.6} />
      </mesh>
      {/* spires + lit windows */}
      {towers.map((t, i) => (
        <group key={i} position={[t.x, 0, t.z]}>
          <mesh position={[0, t.h / 2, 0]}>
            <boxGeometry args={[t.w, t.h, t.w]} />
            <meshStandardMaterial color="#262a33" metalness={0.4} roughness={0.6} />
          </mesh>
          <mesh position={[0, t.h + 0.5, 0]}>
            <coneGeometry args={[t.w * 0.72, 1.2, 4]} />
            <meshStandardMaterial color="#1b1e26" metalness={0.5} roughness={0.5} flatShading />
          </mesh>
          {/* emissive windows */}
          {[-0.4, 0, 0.4].map((dx, k) => (
            <mesh key={k} position={[dx, t.h * 0.55 + (k % 2) * 0.5, t.w / 2 + 0.02]}>
              <boxGeometry args={[0.16, 0.3, 0.02]} />
              <meshStandardMaterial color="#ffb347" emissive="#ffb347" emissiveIntensity={0.9} />
            </mesh>
          ))}
        </group>
      ))}
    </group>
  );
}

export type ViewMode = "default" | "warfront" | "skyline";

export function ViewDecor({ view, reduced }: { view: ViewMode; reduced: boolean }) {
  if (view === "warfront") {
    return (
      <>
        <Tanks />
        <FlybyJet reduced={reduced} />
      </>
    );
  }
  if (view === "skyline") {
    return <Citadel />;
  }
  return null;
}
