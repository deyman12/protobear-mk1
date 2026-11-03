import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import type { Group, Mesh, MeshStandardMaterial } from "three";
import type { CharacterDefinition } from "@/content/characters";
import { useMouseRef } from "@/hooks/useMouse";
import { damp } from "@/lib/utils";
import { Weapon } from "./weapons";

/**
 * PROTOBEAR character assembly — stylized procedural primitives, rendered from
 * a CharacterDefinition (see content/characters.ts). The idle rig (breathing,
 * blink, ear wiggle, head tracking, weapon sway, weight shift) is ref-driven
 * and identical for every variant.
 */
interface Materials {
  fur: MeshStandardMaterial;
}

interface Props {
  character: CharacterDefinition;
  reduced: boolean;
}

export function Protobear({ character: c, reduced }: Props) {
  const root = useRef<Group>(null);
  const head = useRef<Group>(null);
  const earL = useRef<Group>(null);
  const earR = useRef<Group>(null);
  const eyeL = useRef<Mesh>(null);
  const eyeR = useRef<Mesh>(null);
  const muzzle = useRef<Group>(null);
  const chest = useRef<Group>(null);
  const weapon = useRef<Group>(null);
  const blink = useRef(0);
  const t0 = useRef(0);
  const mouse = useMouseRef();

  // the only shared material (used by torso, head, shoulders) — released by hand
  const mats = useMemo<Materials>(() => {
    return {
      fur: new THREE.MeshStandardMaterial({
        color: c.fur,
        roughness: 0.78,
        metalness: 0.05,
      }),
    };
  }, [c]);

  useEffect(() => () => mats.fur.dispose(), [mats]);

  useFrame((_, dt) => {
    if (reduced) return;
    t0.current += dt;
    const t = t0.current;

    // --- breathing on the chest ---
    if (chest.current) {
      const b = Math.sin(t * 1.5) * 0.5 + 0.5;
      chest.current.scale.set(1 + b * 0.035, 1 + b * 0.05, 1 + b * 0.035);
    }

    // --- head turn + slight tilt following mouse ---
    if (head.current) {
      head.current.rotation.y = damp(head.current.rotation.y, mouse.x * 0.5, 3, dt);
      head.current.rotation.z = damp(head.current.rotation.z, -mouse.x * 0.08, 3, dt);
      head.current.rotation.x = damp(head.current.rotation.x, mouse.y * 0.18 - 0.05, 3, dt);
    }

    // --- ear micro-movement ---
    const earWiggle = Math.sin(t * 2.2) * 0.12;
    if (earL.current) earL.current.rotation.z = -0.25 + earWiggle;
    if (earR.current) earR.current.rotation.z = 0.25 - earWiggle;

    // --- blink: quick irregular cycle ---
    blink.current -= dt;
    if (blink.current <= 0) blink.current = 2.4 + Math.random() * 3.4;
    const closed = blink.current < 0.12;
    const eyeScaleY = closed ? 0.08 : 1;
    if (eyeL.current) eyeL.current.scale.y = damp(eyeL.current.scale.y, eyeScaleY, 18, dt);
    if (eyeR.current) eyeR.current.scale.y = damp(eyeR.current.scale.y, eyeScaleY, 18, dt);

    // --- muzzle subtle sway ---
    if (muzzle.current) muzzle.current.rotation.x = Math.sin(t * 0.9) * 0.03;

    // --- weapon idle sway (non-firing pose) ---
    if (weapon.current) {
      weapon.current.rotation.z = 0.35 + Math.sin(t * 0.8) * 0.05;
      weapon.current.rotation.x = 0.02 + Math.sin(t * 1.1) * 0.02;
      weapon.current.position.y = 1.05 - 0.05 + Math.sin(t * 1.3) * 0.012;
    }

    // --- weight shift on the root ---
    if (root.current) {
      root.current.position.y = Math.sin(t * 1.5) * 0.035;
      root.current.rotation.y = Math.sin(t * 0.4) * 0.06;
    }
  });

  return (
    <group ref={root} position={[0, 0, 0]} scale={c.scale ?? 1} dispose={null}>
      {/* ================= LEGS + BOOTS ================= */}
      <group position={[-0.42, 0.05, 0]}>
        <mesh castShadow>
          <capsuleGeometry args={[0.19, 0.42, 6, 10]} />
          <meshStandardMaterial color={c.furShade} roughness={0.85} />
        </mesh>
        <mesh castShadow position={[0, -0.5, 0.06]}>
          <boxGeometry args={[0.34, 0.24, 0.6]} />
          <meshStandardMaterial color={c.armor} roughness={0.5} metalness={0.45} />
        </mesh>
        <mesh castShadow position={[0, -0.5, 0.08]}>
          <boxGeometry args={[0.36, 0.06, 0.62]} />
          <meshStandardMaterial color={c.emissive} emissive={c.emissive} emissiveIntensity={0.6} roughness={0.4} />
        </mesh>
      </group>

      <group position={[0.42, 0.05, 0]}>
        <mesh castShadow>
          <capsuleGeometry args={[0.19, 0.42, 6, 10]} />
          <meshStandardMaterial color={c.furShade} roughness={0.85} />
        </mesh>
        <mesh castShadow position={[0, -0.5, 0.06]}>
          <boxGeometry args={[0.34, 0.24, 0.6]} />
          <meshStandardMaterial color={c.armor} roughness={0.5} metalness={0.45} />
        </mesh>
        <mesh castShadow position={[0, -0.5, 0.08]}>
          <boxGeometry args={[0.36, 0.06, 0.62]} />
          <meshStandardMaterial color={c.emissive} emissive={c.emissive} emissiveIntensity={0.6} roughness={0.4} />
        </mesh>
      </group>

      {/* ================= UTILITY BELT ================= */}
      <mesh position={[0, 0.62, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.45, 0.07, 10, 28]} />
        <meshStandardMaterial color={c.belt} metalness={0.7} roughness={0.4} />
      </mesh>
      <mesh position={[-0.34, 0.6, 0.3]}>
        <boxGeometry args={[0.14, 0.2, 0.1]} />
        <meshStandardMaterial color="#1b1e24" metalness={0.6} roughness={0.35} />
      </mesh>
      <mesh position={[0.34, 0.6, 0.3]}>
        <boxGeometry args={[0.14, 0.2, 0.1]} />
        <meshStandardMaterial color={c.accent} metalness={0.6} roughness={0.35} />
      </mesh>

      {/* ================= TORSO ================= */}
      <mesh castShadow position={[0, 1.05, 0]} material={mats.fur}>
        <capsuleGeometry args={[0.6, 0.55, 10, 16]} />
      </mesh>
      {/* chestplate */}
      <mesh castShadow position={[0, 1.12, 0.26]}>
        <boxGeometry args={[0.92, 0.72, 0.5]} />
        <meshStandardMaterial color={c.armor} roughness={0.4} metalness={0.55} />
      </mesh>
      <mesh position={[0, 1.16, 0.53]}>
        <boxGeometry args={[0.42, 0.34, 0.04]} />
        <meshStandardMaterial color={c.emissive} emissive={c.emissive} emissiveIntensity={0.9} roughness={0.3} />
      </mesh>

      {/* ================= SHOULDERS + ARMS ================= */}
      <group position={[-0.72, 1.35, 0]}>
        <mesh castShadow material={mats.fur}>
          <sphereGeometry args={[0.26, 20, 20]} />
        </mesh>
        <mesh castShadow position={[-0.28, -0.3, 0]}>
          <capsuleGeometry args={[0.15, 0.42, 6, 10]} />
          <meshStandardMaterial color={c.armor} metalness={0.5} roughness={0.4} />
        </mesh>
      </group>
      <group position={[0.72, 1.35, 0]}>
        <mesh castShadow material={mats.fur}>
          <sphereGeometry args={[0.26, 20, 20]} />
        </mesh>
        <mesh castShadow position={[0.3, -0.34, 0.22]} rotation={[0.4, 0, -0.2]}>
          <capsuleGeometry args={[0.15, 0.42, 6, 10]} />
          <meshStandardMaterial color={c.armor} metalness={0.5} roughness={0.4} />
        </mesh>
      </group>

      {/* ================= HEAD ================= */}
      <group ref={head} position={[0, 2.02, 0]}>
        {/* oversized head */}
        <mesh castShadow material={mats.fur}>
          <sphereGeometry args={[0.62, 28, 28]} />
        </mesh>
        {/* neuro-helm canopy */}
        <mesh castShadow position={[0, 0.06, 0]}>
          <sphereGeometry args={[0.66, 28, 20, 0, Math.PI * 2, 0, Math.PI / 2]} />
          <meshStandardMaterial color={c.armor} metalness={0.6} roughness={0.35} transparent opacity={0.94} />
        </mesh>
        {/* visor strip */}
        <mesh position={[0, 0.18, 0.44]}>
          <boxGeometry args={[0.86, 0.16, 0.3]} />
          <meshStandardMaterial color={c.emissive} emissive={c.emissive} emissiveIntensity={1.2} transparent opacity={0.85} />
        </mesh>

        {/* ears */}
        <group ref={earL} position={[-0.44, 0.5, 0]}>
          <mesh castShadow>
            <sphereGeometry args={[0.19, 16, 16]} />
            <meshStandardMaterial color={c.furShade} roughness={0.85} />
          </mesh>
          <mesh position={[0, 0.05, 0.13]}>
            <sphereGeometry args={[0.11, 14, 14]} />
            <meshStandardMaterial color={c.innerEar} roughness={0.9} />
          </mesh>
        </group>
        <group ref={earR} position={[0.44, 0.5, 0]}>
          <mesh castShadow>
            <sphereGeometry args={[0.19, 16, 16]} />
            <meshStandardMaterial color={c.furShade} roughness={0.85} />
          </mesh>
          <mesh position={[0, 0.05, 0.13]}>
            <sphereGeometry args={[0.11, 14, 14]} />
            <meshStandardMaterial color={c.innerEar} roughness={0.9} />
          </mesh>
        </group>

        {/* eyes */}
        <mesh ref={eyeL} position={[-0.22, 0.08, 0.52]}>
          <sphereGeometry args={[0.1, 18, 18]} />
          <meshStandardMaterial color="#081018" emissive={c.emissive} emissiveIntensity={2.4} roughness={0.2} />
        </mesh>
        <mesh ref={eyeR} position={[0.22, 0.08, 0.52]}>
          <sphereGeometry args={[0.1, 18, 18]} />
          <meshStandardMaterial color="#081018" emissive={c.emissive} emissiveIntensity={2.4} roughness={0.2} />
        </mesh>
        {/* mischief-eye glints */}
        <mesh position={[-0.22, 0.08, 0.6]}>
          <sphereGeometry args={[0.035, 12, 12]} />
          <meshStandardMaterial color={c.accent} emissive={c.accent} emissiveIntensity={2} />
        </mesh>
        <mesh position={[0.22, 0.08, 0.6]}>
          <sphereGeometry args={[0.035, 12, 12]} />
          <meshStandardMaterial color={c.accent} emissive={c.accent} emissiveIntensity={2} />
        </mesh>

        {/* muzzle */}
        <group ref={muzzle} position={[0, -0.16, 0.5]}>
          <mesh castShadow>
            <sphereGeometry args={[0.26, 20, 20]} />
            <meshStandardMaterial color={c.muzzle} roughness={0.85} />
          </mesh>
          <mesh position={[0, 0.06, 0.2]}>
            <sphereGeometry args={[0.09, 14, 14]} />
            <meshStandardMaterial color="#221a16" />
          </mesh>
          <mesh position={[0, -0.06, 0.2]}>
            <torusGeometry args={[0.06, 0.018, 8, 16, Math.PI]} />
            <meshStandardMaterial color="#3a2c24" roughness={0.7} />
          </mesh>
        </group>
      </group>

      {/* ================= WEAPON (idle, non-firing) ================= */}
      <group ref={weapon} position={[0.62, 1.05, 0.42]} rotation={[0, 0, 0.35]}>
        <Weapon c={c} />
      </group>
    </group>
  );
}
