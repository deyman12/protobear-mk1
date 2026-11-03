import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import type { Group, Mesh, MeshStandardMaterial } from "three";
import type { CharacterDefinition } from "@/content/characters";
import { useMouseRef } from "@/hooks/useMouse";
import { damp } from "@/lib/utils";
import { Weapon } from "./weapons";

/**
 * PROTOBEAR character assembly v2 — "intentionally designed" procedural build.
 *
 * Redesign goals (from audits/04): armor must contrast with fur, the weapon must
 * be readable in a ready pose held in visible hands, the helmet must read as
 * equipment, and every part layers into a stepped silhouette instead of one
 * capsule. All colors flow from the CharacterDefinition; the idle rig is
 * ref-driven (breath, blink, ears, head track, weapon sway, weight shift).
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
  const armR = useRef<Group>(null);
  const blink = useRef(0);
  const t0 = useRef(0);
  const mouse = useMouseRef();

  // the only shared material (torso + head + shoulders + fists) — released by hand
  const mats = useMemo<Materials>(
    () => ({
      fur: new THREE.MeshStandardMaterial({ color: c.fur, roughness: 0.8, metalness: 0.04 }),
    }),
    [c],
  );
  useEffect(() => () => mats.fur.dispose(), [mats]);

  useFrame((_, dt) => {
    if (reduced) return;
    t0.current += dt;
    const t = t0.current;
    const idle = c.idle;

    // breathing lifts the whole torso group — cadence is part of the identity
    if (chest.current) {
      const b = Math.sin(t * 1.5 * idle.breath) * 0.5 + 0.5;
      chest.current.scale.set(1 + b * 0.03, 1 + b * 0.045, 1 + b * 0.03);
    }

    if (head.current) {
      head.current.rotation.y = damp(head.current.rotation.y, mouse.x * 0.5, 3, dt);
      head.current.rotation.z = damp(head.current.rotation.z, -mouse.x * 0.08, 3, dt);
      head.current.rotation.x = damp(head.current.rotation.x, mouse.y * 0.18 - 0.05, 3, dt);
    }

    const earWiggle = Math.sin(t * 2.2) * 0.12;
    if (earL.current) earL.current.rotation.z = -0.25 + earWiggle;
    if (earR.current) earR.current.rotation.z = 0.25 - earWiggle;

    blink.current -= dt;
    if (blink.current <= 0) blink.current = 2.4 + Math.random() * 3.4;
    const eyeScaleY = blink.current < 0.12 ? 0.08 : 1;
    if (eyeL.current) eyeL.current.scale.y = damp(eyeL.current.scale.y, eyeScaleY, 18, dt);
    if (eyeR.current) eyeR.current.scale.y = damp(eyeR.current.scale.y, eyeScaleY, 18, dt);

    if (muzzle.current) muzzle.current.rotation.x = Math.sin(t * 0.9) * 0.03;

    // weapon: pose + sway amplitude come from the variant's idle profile
    const readyZ = idle.pose === "ready" ? 0.16 : 0.5;
    const readyY = idle.pose === "ready" ? -0.55 : -0.15;
    if (weapon.current) {
      weapon.current.rotation.z = readyZ + Math.sin(t * 0.8) * 0.04 * idle.sway;
      weapon.current.rotation.y = readyY + Math.sin(t * 0.6) * 0.03 * idle.sway;
      weapon.current.position.x = 0.3 + Math.sin(t * 1.1) * 0.008 * idle.sway;
      weapon.current.position.y = 1.16 - (idle.pose === "low" ? 0.22 : 0) + Math.sin(t * 1.3) * 0.012 * idle.sway;
    }
    // right arm reaches to the grip (lowered for "low" pose)
    if (armR.current) {
      const armTarget = (idle.pose === "ready" ? -0.9 : -0.35) + Math.sin(t * 0.8) * 0.03 * idle.sway;
      armR.current.rotation.x = damp(armR.current.rotation.x, armTarget, 4, dt);
    }

    if (root.current) {
      root.current.position.y = Math.sin(t * 1.5 * idle.breath) * 0.035 * idle.sway;
      root.current.rotation.y = Math.sin(t * 0.4) * 0.05;
    }
  });

  return (
    <group ref={root} scale={c.scale ?? 1} dispose={null}>
      {/* ================= TORSO ================= */}
      <group ref={chest}>
        <mesh castShadow position={[0, 1.04, 0]} material={mats.fur}>
          <capsuleGeometry args={[0.58, 0.52, 10, 16]} />
        </mesh>
        {/* ballistic vest: back plate + front plate (stepped silhouette) */}
        <mesh castShadow position={[0, 1.08, -0.3]}>
          <boxGeometry args={[0.92, 0.66, 0.18]} />
          <meshStandardMaterial color={c.armor} roughness={0.45} metalness={0.55} />
        </mesh>
        <mesh castShadow position={[0, 1.1, 0.32]}>
          <boxGeometry args={[0.95, 0.6, 0.2]} />
          <meshStandardMaterial color={c.armor} roughness={0.42} metalness={0.55} />
        </mesh>
        <mesh castShadow position={[0, 0.66, 0.28]}>
          <boxGeometry args={[0.68, 0.34, 0.16]} />
          <meshStandardMaterial color={c.armor} roughness={0.5} metalness={0.5} />
        </mesh>
        {/* plate edge emissive seams — makes the vest read at hero distance */}
        <mesh position={[0, 1.1, 0.425]}>
          <boxGeometry args={[0.97, 0.03, 0.01]} />
          <meshStandardMaterial color={c.emissive} emissive={c.emissive} emissiveIntensity={0.9} />
        </mesh>
        {/* chest core, recessed */}
        <mesh position={[0, 1.14, 0.44]}>
          <boxGeometry args={[0.3, 0.2, 0.04]} />
          <meshStandardMaterial color={c.emissive} emissive={c.emissive} emissiveIntensity={1} roughness={0.3} />
        </mesh>
        {/* shoulder straps */}
        {[-0.27, 0.27].map((x) => (
          <mesh key={x} castShadow position={[x, 1.42, 0.06]} rotation={[0.35, 0, 0]}>
            <boxGeometry args={[0.13, 0.5, 0.07]} />
            <meshStandardMaterial color={c.armor} roughness={0.5} metalness={0.45} />
          </mesh>
        ))}
        {/* utility belt + pouches + holster */}
        <mesh position={[0, 0.56, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.5, 0.07, 10, 28]} />
          <meshStandardMaterial color={c.belt} metalness={0.7} roughness={0.4} />
        </mesh>
        <mesh castShadow position={[-0.28, 0.46, 0.36]}>
          <boxGeometry args={[0.16, 0.2, 0.12]} />
          <meshStandardMaterial color={c.armor} roughness={0.5} metalness={0.4} />
        </mesh>
        <mesh castShadow position={[0.3, 0.46, 0.32]}>
          <boxGeometry args={[0.13, 0.24, 0.12]} />
          <meshStandardMaterial color={c.accent} metalness={0.5} roughness={0.4} />
        </mesh>
        <mesh castShadow position={[0.52, 0.5, -0.05]} rotation={[0, 0.3, 0]}>
          <boxGeometry args={[0.14, 0.3, 0.14]} />
          <meshStandardMaterial color={c.armor} roughness={0.5} metalness={0.4} />
        </mesh>
      </group>

      {/* ================= ARMS ================= */}
      {/* left arm, relaxed down */}
      <group position={[-0.7, 1.34, 0]}>
        <mesh castShadow material={mats.fur}>
          <sphereGeometry args={[0.24, 18, 18]} />
        </mesh>
        <mesh castShadow position={[-0.1, -0.26, 0.02]} rotation={[0, 0, 0.18]}>
          <capsuleGeometry args={[0.13, 0.26, 6, 10]} />
          <meshStandardMaterial color={c.armor} roughness={0.5} metalness={0.45} />
        </mesh>
        <mesh castShadow position={[-0.16, -0.56, 0.04]} rotation={[0, 0, 0.22]}>
          <capsuleGeometry args={[0.115, 0.22, 6, 10]} />
          <meshStandardMaterial color={c.armor} roughness={0.5} metalness={0.45} />
        </mesh>
        {/* fist */}
        <mesh castShadow position={[-0.2, -0.76, 0.06]} material={mats.fur}>
          <sphereGeometry args={[0.135, 14, 14]} />
        </mesh>
      </group>

      {/* right arm — reaches forward into the weapon grip */}
      <group ref={armR} position={[0.7, 1.34, 0]}>
        <mesh castShadow material={mats.fur}>
          <sphereGeometry args={[0.24, 18, 18]} />
        </mesh>
        <mesh castShadow position={[0.06, -0.26, 0.14]} rotation={[-0.35, 0, -0.15]}>
          <capsuleGeometry args={[0.13, 0.26, 6, 10]} />
          <meshStandardMaterial color={c.armor} roughness={0.5} metalness={0.45} />
        </mesh>
        <mesh castShadow position={[0.1, -0.5, 0.34]} rotation={[-0.9, 0, -0.1]}>
          <capsuleGeometry args={[0.115, 0.22, 6, 10]} />
          <meshStandardMaterial color={c.armor} roughness={0.5} metalness={0.45} />
        </mesh>
        <mesh castShadow position={[0.1, -0.62, 0.5]} material={mats.fur}>
          <sphereGeometry args={[0.14, 14, 14]} />
        </mesh>
      </group>

      {/* ================= LEGS ================= */}
      {[-0.34, 0.34].map((x) => (
        <group key={x} position={[x, 0.04, 0]}>
          <mesh castShadow position={[0, 0.32, 0]}>
            <capsuleGeometry args={[0.17, 0.26, 6, 10]} />
            <meshStandardMaterial color={c.furShade} roughness={0.85} />
          </mesh>
          {/* knee pad */}
          <mesh castShadow position={[0, 0.08, 0.12]}>
            <boxGeometry args={[0.18, 0.14, 0.12]} />
            <meshStandardMaterial color={c.armor} roughness={0.5} metalness={0.45} />
          </mesh>
          <mesh castShadow position={[0, -0.24, 0]}>
            <capsuleGeometry args={[0.14, 0.24, 6, 10]} />
            <meshStandardMaterial color={c.armor} roughness={0.55} metalness={0.4} />
          </mesh>
          {/* boot: body + toe cap + emissive sole */}
          <mesh castShadow position={[0, -0.5, 0.05]}>
            <boxGeometry args={[0.3, 0.18, 0.46]} />
            <meshStandardMaterial color={c.armor} roughness={0.45} metalness={0.5} />
          </mesh>
          <mesh castShadow position={[0, -0.52, 0.3]}>
            <boxGeometry args={[0.28, 0.12, 0.12]} />
            <meshStandardMaterial color={c.armor} roughness={0.45} metalness={0.5} />
          </mesh>
          <mesh position={[0, -0.585, 0.05]}>
            <boxGeometry args={[0.31, 0.05, 0.5]} />
            <meshStandardMaterial color={c.emissive} emissive={c.emissive} emissiveIntensity={0.55} roughness={0.4} />
          </mesh>
        </group>
      ))}

      {/* ================= HEAD ================= */}
      <group ref={head} position={[0, 2.02, 0]}>
        <mesh castShadow material={mats.fur}>
          <sphereGeometry args={[0.6, 28, 28]} />
        </mesh>
        {/* snout bridge + muzzle */}
        <mesh castShadow position={[0, -0.05, 0.42]} material={mats.fur}>
          <sphereGeometry args={[0.22, 18, 18]} />
        </mesh>
        <group ref={muzzle} position={[0, -0.14, 0.52]}>
          <mesh castShadow>
            <sphereGeometry args={[0.24, 20, 20]} />
            <meshStandardMaterial color={c.muzzle} roughness={0.85} />
          </mesh>
          <mesh position={[0, 0.07, 0.19]}>
            <sphereGeometry args={[0.085, 14, 14]} />
            <meshStandardMaterial color="#221a16" />
          </mesh>
          <mesh position={[0, -0.06, 0.19]}>
            <torusGeometry args={[0.055, 0.016, 8, 16, Math.PI]} />
            <meshStandardMaterial color="#3a2c24" roughness={0.7} />
          </mesh>
        </group>
        {/* helmet: dome + rim + chin strap */}
        <mesh castShadow position={[0, 0.05, 0]}>
          <sphereGeometry args={[0.67, 28, 20, 0, Math.PI * 2, 0, Math.PI * 0.58]} />
          <meshStandardMaterial color={c.armor} metalness={0.55} roughness={0.38} />
        </mesh>
        <mesh position={[0, 0.02, 0]} rotation={[Math.PI / 2 - 0.5, 0, 0]}>
          <torusGeometry args={[0.5, 0.035, 10, 32, Math.PI * 1.15]} />
          <meshStandardMaterial color={c.armor} metalness={0.6} roughness={0.35} />
        </mesh>
        {/* visor band (under the dome rim) */}
        <mesh position={[0, 0.13, 0.47]}>
          <boxGeometry args={[0.82, 0.13, 0.22]} />
          <meshStandardMaterial color={c.emissive} emissive={c.emissive} emissiveIntensity={1.15} transparent opacity={0.88} />
        </mesh>
        {/* helmet ear pods */}
        {[-0.52, 0.52].map((x) => (
          <group key={x} position={[x, 0.02, 0]}>
            <mesh castShadow>
              <boxGeometry args={[0.14, 0.2, 0.2]} />
              <meshStandardMaterial color={c.armor} metalness={0.55} roughness={0.4} />
            </mesh>
            <mesh position={[x * 0.14, 0, 0]}>
              <boxGeometry args={[0.03, 0.08, 0.1]} />
              <meshStandardMaterial color={c.emissive} emissive={c.emissive} emissiveIntensity={1.1} />
            </mesh>
          </group>
        ))}
        {/* ears mounted on the helm (identity!) */}
        <group ref={earL} position={[-0.38, 0.52, 0]}>
          <mesh castShadow>
            <sphereGeometry args={[0.16, 16, 16]} />
            <meshStandardMaterial color={c.furShade} roughness={0.85} />
          </mesh>
          <mesh position={[0, 0.04, 0.1]}>
            <sphereGeometry args={[0.09, 14, 14]} />
            <meshStandardMaterial color={c.innerEar} roughness={0.9} />
          </mesh>
        </group>
        <group ref={earR} position={[0.38, 0.52, 0]}>
          <mesh castShadow>
            <sphereGeometry args={[0.16, 16, 16]} />
            <meshStandardMaterial color={c.furShade} roughness={0.85} />
          </mesh>
          <mesh position={[0, 0.04, 0.1]}>
            <sphereGeometry args={[0.09, 14, 14]} />
            <meshStandardMaterial color={c.innerEar} roughness={0.9} />
          </mesh>
        </group>
        {/* eyes */}
        <mesh ref={eyeL} position={[-0.19, 0.0, 0.52]}>
          <sphereGeometry args={[0.09, 16, 16]} />
          <meshStandardMaterial color="#081018" emissive={c.emissive} emissiveIntensity={2.4} roughness={0.2} />
        </mesh>
        <mesh ref={eyeR} position={[0.19, 0.0, 0.52]}>
          <sphereGeometry args={[0.09, 16, 16]} />
          <meshStandardMaterial color="#081018" emissive={c.emissive} emissiveIntensity={2.4} roughness={0.2} />
        </mesh>
        {/* mischief glints */}
        {[-0.19, 0.19].map((x) => (
          <mesh key={x} position={[x, 0.0, 0.59]}>
            <sphereGeometry args={[0.032, 12, 12]} />
            <meshStandardMaterial color={c.accent} emissive={c.accent} emissiveIntensity={2} />
          </mesh>
        ))}
      </group>

      {/* ================= WEAPON (ready pose, across the chest) ================= */}
      <group ref={weapon} position={[0.3, 1.16, 0.5]} rotation={[0, -0.55, 0.16]}>
        <Weapon c={c} />
      </group>
    </group>
  );
}
