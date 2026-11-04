import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import type { Quality } from "@/hooks/useAdaptiveQuality";
import { useEnvironmentSelection } from "@/state/showcase";

/**
 * Per-environment set dressing — brief §6: environments must read as PLACES,
 * not recolors. Structure:
 *   1. HangarBase  — shared architecture every theme lives in (platform,
 *      distant towers, framing arch)
 *   2. Identity layer — one architectural bay per theme (§6.1–6.4):
 *      grid conduits / cryo vault / stealth monoliths / foundry machinery
 *
 * All sets sit behind/around the character, use few meshes gated by quality,
 * and animate without per-frame allocations.
 */

/* ------------------------------- shared base ------------------------------ */

function HangarBase({ quality }: { quality: Quality }) {
  const env = useEnvironmentSelection();
  const count = quality === "low" ? 6 : quality === "medium" ? 10 : 14;
  const towers = useMemo(
    () =>
      Array.from({ length: count }, (_, i) => ({
        x: -20 + (i / (count - 1)) * 40 + Math.sin(i * 3.7) * 2.5,
        z: -16 - ((i * 37) % 8),
        w: 1.4 + ((i * 17) % 10) / 6,
        h: 3 + ((i * 29) % 12) / 2.4,
      })),
    [count]
  );
  const winMat = useRef<THREE.MeshBasicMaterial>(null);
  useFrame((state) => {
    if (!winMat.current) return;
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

/* ------------------------------ 6.1 cyber grid ---------------------------- */

function GridBay({ quality }: { quality: Quality }) {
  const env = useEnvironmentSelection();
  // data conduits: emissive lines running from the arch into the tower field
  const conduits = useMemo(() => {
    const n = quality === "low" ? 3 : 6;
    return Array.from({ length: n }, (_, i) => ({
      x: -9 + (i / (n - 1)) * 18,
      y: -0.55,
      len: 10 + ((i * 23) % 7),
    }));
  }, [quality]);
  const flow = useRef<THREE.MeshBasicMaterial>(null);
  useFrame((state) => {
    if (!flow.current) return;
    // packet pulses along the conduits
    flow.current.opacity = 0.35 + ((Math.sin(state.clock.elapsedTime * 4) + 1) / 2) * 0.45;
  });
  return (
    <group>
      {conduits.map((c, i) => (
        <group key={i}>
          <mesh position={[c.x, c.y, -c.len / 2 - 3]}>
            <boxGeometry args={[0.06, 0.06, c.len]} />
            <meshBasicMaterial color={env.ground.ring} transparent opacity={0.28} />
          </mesh>
          {i % 2 === 0 && (
            <mesh position={[c.x, c.y + 0.02, -5 - ((i * 13) % 6)]}>
              <boxGeometry args={[0.12, 0.03, 1.6]} />
              <meshBasicMaterial ref={i === 0 ? flow : undefined} color={env.ground.ring} transparent opacity={0.6} />
            </mesh>
          )}
        </group>
      ))}
    </group>
  );
}

/* ------------------------------- 6.2 frost -------------------------------- */

function FrostBay({ reduced, quality }: { reduced: boolean; quality: Quality }) {
  const env = useEnvironmentSelection();
  // cryo-vault ribs framing the bay (arched supports over the platform)
  const ribs = useMemo(() => [-3.4, -4.4, -5.6].map((z, i) => ({ z, r: 2.6 + i * 0.5 })), []);
  // ice spire field — clustered crystals with a cold emissive rim
  const count = quality === "low" ? 6 : 12;
  const spires = useMemo(
    () =>
      Array.from({ length: count }, (_, i) => {
        const cluster = i % 3;
        const cx = [-5.5, 0, 5.5][cluster] + Math.sin(i * 2.3) * 1.6;
        const cz = -5 - cluster * 2.2 - ((i * 31) % 30) / 10;
        return {
          x: cx,
          z: cz,
          h: 0.9 + ((i * 41) % 10) / 5.5,
          r: 0.16 + ((i * 13) % 7) / 42,
          tilt: Math.sin(i * 7) * 0.22,
          ph: (i * 61) % 7,
        };
      }),
    [count]
  );
  // frozen relay pylon — hex pillar with an ice cap, one per side
  const pylons = useMemo(
    () => [
      { x: -3.6, z: -3.2, h: 2.2 },
      { x: 3.6, z: -3.8, h: 2.7 },
    ],
    []
  );
  const capMat = useRef<THREE.MeshStandardMaterial>(null);
  useFrame((state) => {
    if (reduced || !capMat.current) return;
    capMat.current.emissiveIntensity = 0.3 + Math.sin(state.clock.elapsedTime * 0.8) * 0.12;
  });

  return (
    <group>
      {/* vault ribs */}
      {ribs.map((r, i) => (
        <mesh key={i} position={[0, 2.6, r.z]}>
          <torusGeometry args={[r.r, 0.05, 8, 32, Math.PI]} />
          <meshStandardMaterial color="#2b3a4a" metalness={0.5} roughness={0.4} emissive={env.ground.ring} emissiveIntensity={0.12} />
        </mesh>
      ))}
      {/* spire field */}
      <group>
        {spires.map((s, i) => (
          <mesh key={i} position={[s.x, s.h / 2 - 0.6, s.z]} rotation={[s.tilt, i, s.tilt * 0.5]}>
            <coneGeometry args={[s.r, s.h, 5]} />
            <meshStandardMaterial
              color="#9fd8ef"
              emissive={env.ground.ring}
              emissiveIntensity={0.3}
              metalness={0.25}
              roughness={0.15}
              flatShading
            />
          </mesh>
        ))}
      </group>
      {/* relay pylons */}
      {pylons.map((p, i) => (
        <group key={i} position={[p.x, 0, p.z]}>
          <mesh position={[0, p.h / 2 - 0.6, 0]}>
            <cylinderGeometry args={[0.22, 0.3, p.h, 6]} />
            <meshStandardMaterial color="#263442" metalness={0.55} roughness={0.4} />
          </mesh>
          <mesh position={[0, p.h - 0.45, 0]}>
            <coneGeometry args={[0.34, 0.5, 6]} />
            <meshStandardMaterial ref={i === 0 ? capMat : undefined} color="#cfeefc" emissive={env.ground.ring} emissiveIntensity={0.35} roughness={0.2} flatShading />
          </mesh>
        </group>
      ))}
      {/* ground ice sheet under the platform */}
      <mesh position={[0, -0.72, -3]} rotation={[-Math.PI / 2, 0, 0.3]}>
        <circleGeometry args={[7.5, 7]} />
        <meshStandardMaterial color="#12222e" emissive={env.ground.ring} emissiveIntensity={0.05} metalness={0.6} roughness={0.25} />
      </mesh>
    </group>
  );
}

/* ------------------------------- 6.3 shadow ------------------------------- */

function ShadowBay({ reduced, quality }: { reduced: boolean; quality: Quality }) {
  const env = useEnvironmentSelection();
  // monolith slabs — layered silhouettes in two depth rows
  const rowCount = quality === "low" ? 1 : 2;
  const slabs = useMemo(
    () =>
      Array.from({ length: rowCount }, (_, row) =>
        Array.from({ length: row === 0 ? 5 : 4 }, (_, i) => ({
          x: -8 + (i + (row % 2) * 0.5) * (16 / 5) + Math.sin(i * 5.1 + row) * 1.2,
          z: -7 - row * 4.5,
          w: 0.5 + ((i * 19 + row * 7) % 10) / 14,
          h: 2.4 + ((i * 23 + row * 11) % 10) / 3.2,
          ph: (i * 47 + row * 13) % 7,
        }))
      ).flat(),
    [rowCount]
  );
  const tipMat = useRef<THREE.MeshBasicMaterial>(null);
  useFrame((state) => {
    if (reduced || !tipMat.current) return;
    // stealth beacon blink — slow, irregular-feeling pair of sines
    tipMat.current.opacity = 0.25 + ((Math.sin(state.clock.elapsedTime * 1.3) + Math.sin(state.clock.elapsedTime * 0.37)) / 2 + 1) * 0.3;
  });
  return (
    <group>
      {slabs.map((s, i) => (
        <group key={i} position={[s.x, 0, s.z]}>
          <mesh position={[0, s.h / 2 - 0.6, 0]} rotation={[0, Math.sin(i * 3) * 0.15, 0]}>
            <boxGeometry args={[s.w, s.h, s.w * 0.6]} />
            <meshStandardMaterial color="#0b0d14" metalness={0.7} roughness={0.35} emissive={env.ground.ring} emissiveIntensity={0.04} />
          </mesh>
          {/* purple edge glow strip */}
          <mesh position={[s.w / 2 + 0.005, s.h / 2 - 0.6, 0]}>
            <boxGeometry args={[0.02, s.h * 0.85, 0.04]} />
            <meshBasicMaterial color={env.ground.ring} transparent opacity={0.5} />
          </mesh>
          {i === 2 && (
            <mesh position={[0, s.h + 0.1, 0]}>
              <sphereGeometry args={[0.06, 8, 8]} />
              <meshBasicMaterial ref={tipMat} color={env.ground.ring} transparent opacity={0.6} />
            </mesh>
          )}
        </group>
      ))}
      {/* floating stealth sigil — a tilted broken ring behind the arch */}
      <mesh position={[0, 3.1, -6.5]} rotation={[0.5, 0.2, 0.15]}>
        <torusGeometry args={[2.1, 0.03, 8, 48, Math.PI * 1.45]} />
        <meshStandardMaterial color={env.debris.color} emissive={env.ground.ring} emissiveIntensity={0.65} metalness={0.5} roughness={0.3} />
      </mesh>
      {/* dark under-platform skirt so the bay floor reads black */}
      <mesh position={[0, -0.75, -3]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[8, 24]} />
        <meshStandardMaterial color="#0a0b10" metalness={0.4} roughness={0.7} />
      </mesh>
    </group>
  );
}

/* ------------------------------- 6.4 forge -------------------------------- */

function ForgeBay({ reduced, quality }: { reduced: boolean; quality: Quality }) {
  const env = useEnvironmentSelection();
  // piston presses — heavy columns that stroke up and down
  const count = quality === "low" ? 2 : 3;
  const pistons = useMemo(
    () =>
      Array.from({ length: count }, (_, i) => ({
        x: -4.5 + i * 4.5,
        z: -4.2 - (i % 2) * 1.4,
        ph: (i * 71) % 7,
        h: 2.4 + i * 0.3,
      })),
    [count]
  );
  // machine blocks with pipework
  const blocks = useMemo(
    () => [
      { x: -6.4, z: -5.4, w: 1.8, h: 1.5 },
      { x: 6.2, z: -6.2, w: 2.2, h: 1.9 },
      { x: 0.5, z: -7.6, w: 2.6, h: 1.4 },
    ],
    []
  );
  const crucible = useRef<THREE.MeshBasicMaterial>(null);
  useFrame((state) => {
    if (reduced || !crucible.current) return;
    crucible.current.opacity = 0.5 + Math.sin(state.clock.elapsedTime * 2.6) * 0.2;
  });

  const pistonRefs = useRef<(THREE.Mesh | null)[]>([]);
  useFrame((state) => {
    if (reduced) return;
    pistonRefs.current.forEach((m, i) => {
      if (!m) return;
      m.position.y = pistons[i].h / 2 + 0.55 + Math.sin(state.clock.elapsedTime * 1.6 + pistons[i].ph) * 0.45;
    });
  });

  return (
    <group>
      {/* crucible glow pit behind the platform */}
      <mesh position={[0, -0.7, -5.5]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[1.7, 24]} />
        <meshBasicMaterial ref={crucible} color={env.ground.ring} transparent opacity={0.55} />
      </mesh>
      {/* machine blocks + pipes */}
      {blocks.map((b, i) => (
        <group key={i} position={[b.x, 0, b.z]}>
          <mesh position={[0, b.h / 2 - 0.6, 0]}>
            <boxGeometry args={[b.w, b.h, b.w * 0.8]} />
            <meshStandardMaterial color="#2a2318" metalness={0.65} roughness={0.45} emissive={env.debris.emissive} emissiveIntensity={0.06} />
          </mesh>
          <mesh position={[0, b.h - 0.3, b.w * 0.4 + 0.05]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.09, 0.09, b.w * 0.7, 8]} />
            <meshStandardMaterial color="#4a3d26" metalness={0.8} roughness={0.3} />
          </mesh>
          {/* warning stripe */}
          <mesh position={[0, -0.35, b.w * 0.4 + 0.06]}>
            <boxGeometry args={[b.w * 0.8, 0.08, 0.02]} />
            <meshBasicMaterial color={env.ground.ring} transparent opacity={0.4} />
          </mesh>
        </group>
      ))}
      {/* piston presses */}
      {pistons.map((p, i) => (
        <group key={i} position={[p.x, 0, p.z]}>
          {/* frame rails */}
          <mesh position={[-0.5, p.h / 2 - 0.2, 0]}>
            <boxGeometry args={[0.16, p.h, 0.3]} />
            <meshStandardMaterial color="#33291a" metalness={0.6} roughness={0.5} />
          </mesh>
          <mesh position={[0.5, p.h / 2 - 0.2, 0]}>
            <boxGeometry args={[0.16, p.h, 0.3]} />
            <meshStandardMaterial color="#33291a" metalness={0.6} roughness={0.5} />
          </mesh>
          {/* stroking ram */}
          <mesh
            ref={(m) => {
              pistonRefs.current[i] = m;
            }}
            position={[0, p.h / 2 + 0.55, 0]}
          >
            <cylinderGeometry args={[0.34, 0.4, 1.1, 12]} />
            <meshStandardMaterial color={env.debris.color} metalness={0.75} roughness={0.35} emissive={env.debris.emissive} emissiveIntensity={0.12} />
          </mesh>
          {/* anvil base */}
          <mesh position={[0, -0.45, 0]}>
            <boxGeometry args={[1.3, 0.5, 0.9]} />
            <meshStandardMaterial color="#1f1a12" metalness={0.5} roughness={0.6} />
          </mesh>
        </group>
      ))}
      {/* smokestack pair */}
      {[-7.8, 7.6].map((x, i) => (
        <mesh key={i} position={[x, 2.2, -8.5]} rotation={[0, 0, i === 0 ? 0.04 : -0.04]}>
          <cylinderGeometry args={[0.32, 0.45, 5, 10]} />
          <meshStandardMaterial color="#241d13" metalness={0.55} roughness={0.55} />
        </mesh>
      ))}
    </group>
  );
}

/* --------------------------------- switch --------------------------------- */

export function EnvironmentDecor({ reduced, quality }: { reduced: boolean; quality: Quality }) {
  const env = useEnvironmentSelection();
  return (
    <group>
      <HangarBase quality={quality} />
      {env.decor === "ice-shards" && <FrostBay reduced={reduced} quality={quality} />}
      {env.decor === "shadow-arcs" && <ShadowBay reduced={reduced} quality={quality} />}
      {env.decor === "forge-pillars" && <ForgeBay reduced={reduced} quality={quality} />}
      {!env.decor && <GridBay quality={quality} />}
    </group>
  );
}
