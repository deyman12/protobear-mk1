import type { CharacterDefinition } from "@/content/characters";

/**
 * Weapon assemblies for the character variants.
 *
 * Each is a stylized procedural build (boxes/cylinders) with an emissive energy
 * identity taken from the character definition. Materials are declarative JSX so
 * the reconciler disposes them on switch; the parent `<group ref={weapon}>` in
 * Protobear.tsx applies the shared idle sway.
 *
 * Positions/orientations are tuned for the group anchor at the right paw
 * (see Protobear.tsx: position [0.62, 1.05, 0.42]).
 */

interface Props {
  c: CharacterDefinition;
}

/** AK-CYBER — box-frame energy rifle (the WARBEAR MK1 original). */
export function WeaponAkCyber({ c }: Props) {
  return (
    <>
      <mesh castShadow>
        <boxGeometry args={[0.09, 0.09, 0.9]} />
        <meshStandardMaterial color={c.armor} metalness={0.7} roughness={0.35} />
      </mesh>
      <mesh castShadow position={[0, -0.16, 0.08]}>
        <boxGeometry args={[0.08, 0.28, 0.14]} />
        <meshStandardMaterial color={c.belt} metalness={0.6} roughness={0.4} />
      </mesh>
      <mesh position={[0, 0.04, -0.5]}>
        <boxGeometry args={[0.05, 0.05, 0.24]} />
        <meshStandardMaterial color={c.emissive} emissive={c.emissive} emissiveIntensity={1} />
      </mesh>
      <mesh position={[0, -0.02, -0.7]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.03, 0.03, 0.3, 12]} />
        <meshStandardMaterial color="#2a3038" metalness={0.8} roughness={0.3} />
      </mesh>
    </>
  );
}

/** Energy katana — long blade, disc guard, wrapped grip (FROST SENTINEL). */
export function WeaponEnergyKatana({ c }: Props) {
  return (
    <>
      {/* grip */}
      <mesh castShadow position={[0, 0.12, 0.24]} rotation={[0.18, 0, 0]}>
        <cylinderGeometry args={[0.035, 0.04, 0.34, 10]} />
        <meshStandardMaterial color="#1a1d24" roughness={0.6} />
      </mesh>
      {/* disc guard */}
      <mesh position={[0, 0.02, 0.14]} rotation={[0, 0, 0]}>
        <cylinderGeometry args={[0.09, 0.09, 0.025, 16]} />
        <meshStandardMaterial color={c.armor} metalness={0.7} roughness={0.3} />
      </mesh>
      {/* blade: emissive slab + hot core */}
      <mesh castShadow position={[0, -0.42, -0.12]} rotation={[0.06, 0, 0]}>
        <boxGeometry args={[0.028, 0.05, 0.98]} />
        <meshStandardMaterial
          color={c.emissive}
          emissive={c.emissive}
          emissiveIntensity={1.6}
          roughness={0.2}
        />
      </mesh>
      <mesh position={[0, -0.42, -0.12]} rotation={[0.06, 0, 0]}>
        <boxGeometry args={[0.012, 0.02, 0.98]} />
        <meshStandardMaterial color="#ffffff" emissive="#ffffff" emissiveIntensity={1.4} />
      </mesh>
      {/* tip */}
      <mesh position={[0, -0.45, -0.64]} rotation={[0.06, 0, 0]}>
        <coneGeometry args={[0.026, 0.1, 4]} />
        <meshStandardMaterial color={c.emissive} emissive={c.emissive} emissiveIntensity={1.6} />
      </mesh>
    </>
  );
}

/** Dual blades — crossed short emissive sabers (SHADOW PROTOCOL). */
export function WeaponDualBlades({ c }: Props) {
  return (
    <>
      {[1, -1].map((side) => (
        <group key={side} rotation={[0, 0, side * 0.42]}>
          <mesh castShadow position={[0, 0.16, 0.18]}>
            <cylinderGeometry args={[0.03, 0.035, 0.26, 10]} />
            <meshStandardMaterial color="#15171d" roughness={0.55} />
          </mesh>
          <mesh castShadow position={[0, -0.2, 0]}>
            <boxGeometry args={[0.024, 0.05, 0.56]} />
            <meshStandardMaterial
              color={c.emissive}
              emissive={c.emissive}
              emissiveIntensity={1.7}
              roughness={0.2}
            />
          </mesh>
          <mesh position={[0, -0.2, 0]}>
            <boxGeometry args={[0.01, 0.018, 0.56]} />
            <meshStandardMaterial color="#ffffff" emissive="#ffffff" emissiveIntensity={1.3} />
          </mesh>
        </group>
      ))}
      {/* center hub */}
      <mesh castShadow>
        <cylinderGeometry args={[0.05, 0.05, 0.1, 12]} />
        <meshStandardMaterial color={c.armor} metalness={0.7} roughness={0.3} />
      </mesh>
    </>
  );
}

/** Titan hammer — heavy shaft + massive emissive-seamed head (TITAN BEAR). */
export function WeaponTitanHammer({ c }: Props) {
  return (
    <>
      {/* shaft */}
      <mesh castShadow position={[0, 0.05, 0]}>
        <cylinderGeometry args={[0.045, 0.05, 1.0, 10]} />
        <meshStandardMaterial color={c.armor} metalness={0.6} roughness={0.45} />
      </mesh>
      {/* head */}
      <mesh castShadow position={[0, -0.5, 0]}>
        <boxGeometry args={[0.4, 0.28, 0.3]} />
        <meshStandardMaterial color={c.armor} metalness={0.75} roughness={0.35} />
      </mesh>
      {/* emissive seams */}
      {[-0.5, 0.5].map((sx) => (
        <mesh key={sx} position={[sx * 0.2, -0.5, 0.16]}>
          <boxGeometry args={[0.3, 0.035, 0.01]} />
          <meshStandardMaterial color={c.emissive} emissive={c.emissive} emissiveIntensity={1.4} />
        </mesh>
      ))}
      <mesh position={[0, -0.5, 0.16]}>
        <boxGeometry args={[0.035, 0.24, 0.01]} />
        <meshStandardMaterial color={c.accent} emissive={c.accent} emissiveIntensity={1.2} />
      </mesh>
      {/* pommel ring */}
      <mesh position={[0, 0.56, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.06, 0.016, 8, 16]} />
        <meshStandardMaterial color={c.belt} metalness={0.6} roughness={0.4} />
      </mesh>
    </>
  );
}

export function Weapon({ c }: Props) {
  switch (c.weapon) {
    case "ak-cyber":
      return <WeaponAkCyber c={c} />;
    case "energy-katana":
      return <WeaponEnergyKatana c={c} />;
    case "dual-blades":
      return <WeaponDualBlades c={c} />;
    case "titan-hammer":
      return <WeaponTitanHammer c={c} />;
  }
}
