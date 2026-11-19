import { Suspense, useEffect, useRef, useState } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import * as THREE from "three";
import { useCharacterSelection, useEnvironmentSelection } from "@/state/showcase";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { Protobear } from "./Protobear";
import { ProtobearGLB } from "./ProtobearGLB";

/**
 * Sentinel Archive viewport — a second, small renderer dedicated to character
 * inspection. Mounts only when the section is near the viewport; orbits via
 * OrbitControls (touch-friendly); re-colors lights/platform per environment.
 */

function ShowcaseLights() {
  const env = useEnvironmentSelection();
  const key = useRef<THREE.DirectionalLight>(null);
  const p1 = useRef<THREE.PointLight>(null);
  const p2 = useRef<THREE.PointLight>(null);
  const ambient = useRef<THREE.AmbientLight>(null);
  const pulse = useRef(0);

  useEffect(() => {
    // seed colors instantly on environment switch; intensities lerp in useFrame
    p1.current?.color.set(env.points[0].color);
    p2.current?.color.set(env.points[1].color);
    ambient.current?.color.set(env.ambient.color);
  }, [env]);

  useFrame((_, dt) => {
    pulse.current += dt;
    const k = Math.min(1, dt * 4);
    // key stays NEUTRAL white: the archive's job is to show the character's
    // true palette — env color comes from the fills/platform instead. Without
    // this, a near-white fur under the amber CYBER key reads as a gold bear.
    if (key.current) key.current.intensity += (env.key.intensity - key.current.intensity) * k;
    if (p1.current) p1.current.intensity += (env.points[0].intensity * 0.28 - p1.current.intensity) * k;
    if (p2.current) p2.current.intensity += (env.points[1].intensity * 0.28 - p2.current.intensity) * k;
    if (ambient.current) ambient.current.intensity += (env.ambient.intensity * 3 - ambient.current.intensity) * k;
    // the key light breathes, same as the backdrop scene
    if (key.current) key.current.intensity += Math.sin(pulse.current * 0.7) * 0.1 * dt;
  });

  return (
    <>
      <ambientLight ref={ambient} intensity={0.4} color={env.ambient.color} />
      <directionalLight ref={key} position={[4, 6, 5]} intensity={env.key.intensity} color="#e9edf4" />
      <pointLight ref={p1} position={[-3.5, 2.5, -2]} intensity={env.points[0].intensity * 0.5} color={env.points[0].color} distance={18} decay={2} />
      <pointLight ref={p2} position={[3, -0.5, 3]} intensity={env.points[1].intensity * 0.5} color={env.points[1].color} distance={14} decay={2} />
      {/* env-tinted kicker from behind for silhouette separation */}
      <pointLight position={[-2.5, 3, -3.5]} intensity={6} color={env.ground.ring} distance={16} decay={2} />
    </>
  );
}

function Platform() {
  const env = useEnvironmentSelection();
  const ring = useRef<THREE.MeshBasicMaterial>(null);
  useEffect(() => {
    ring.current?.color.set(env.ground.ring);
  }, [env]);
  return (
    <group position={[0, -0.02, 0]}>
      <mesh receiveShadow position={[0, -0.06, 0]}>
        <cylinderGeometry args={[1.7, 1.9, 0.12, 48]} />
        <meshStandardMaterial color={env.ground.disc} metalness={0.5} roughness={0.5} />
      </mesh>
      <mesh position={[0, 0.012, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[1.55, 1.68, 48]} />
        <meshBasicMaterial ref={ring} color={env.ground.ring} transparent opacity={0.75} side={THREE.DoubleSide} />
      </mesh>
    </group>
  );
}

function CharacterRig({ reduced }: { reduced: boolean }) {
  const character = useCharacterSelection();
  const group = useRef<THREE.Group>(null);
  const dip = useRef(1); // 0..1 switch-dip animation clock
  const lastId = useRef(character.id);

  useEffect(() => {
    if (lastId.current !== character.id) {
      lastId.current = character.id;
      dip.current = 0;
    }
  }, [character.id]);

  useFrame((_, dt) => {
    if (!group.current) return;
    // switch dip: quick scale inhale/exhale when the variant changes
    dip.current = Math.min(1, dip.current + dt * 2.2);
    const s = (character.scale ?? 1) * (1 - Math.sin(dip.current * Math.PI) * 0.1);
    group.current.scale.setScalar(s);
  });

  return (
    <group ref={group}>
      <Suspense fallback={<Protobear character={character} reduced={reduced} />}>
        <ProtobearGLB character={character} reduced={reduced} />
      </Suspense>
    </group>
  );
}

export function ShowcaseCanvas() {
  const reduced = useReducedMotion();
  const env = useEnvironmentSelection();
  const bg = useRef<THREE.Color>(null);
  const host = useRef<HTMLDivElement>(null);
  // The archive is a second WebGL context. Rendering it at 60 fps while the
  // window is minimised (display:none) or the tab is hidden burns a battery
  // for pixels nobody can see (audit 3D-003 / PERF-004). Gate on visibility.
  const [onScreen, setOnScreen] = useState(true);
  const [pageHidden, setPageHidden] = useState(() => typeof document !== "undefined" && document.hidden);
  const invalidateRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    const el = host.current;
    if (!el) return;
    const io = new IntersectionObserver(
      (entries) => setOnScreen(entries[0]?.isIntersecting ?? true),
      { threshold: 0.01 },
    );
    io.observe(el);
    const onVis = () => setPageHidden(document.hidden);
    document.addEventListener("visibilitychange", onVis);
    return () => {
      io.disconnect();
      document.removeEventListener("visibilitychange", onVis);
    };
  }, []);

  const running = onScreen && !pageHidden;

  useEffect(() => {
    bg.current?.set(env.background);
    invalidateRef.current?.(); // one frame after a theme switch while gated
  }, [env]);

  return (
    <div ref={host} className="h-full w-full">
    <Canvas onCreated={({ gl, invalidate }) => {
          (window as unknown as Record<string, unknown>).__pbRendererShowcase = gl;
          invalidateRef.current = invalidate;
        }}
      frameloop={running ? "always" : "demand"}
      dpr={[1, 1.5]}
      camera={{ position: [0, 1.6, 5.4], fov: 38 }}
      gl={{ antialias: true, alpha: false, powerPreference: "low-power" }}
      style={{ touchAction: "none" }}
    >
      <color ref={bg} attach="background" args={[env.background]} />
      <ShowcaseLights />
      <Platform />
      <CharacterRig reduced={reduced} />
      <OrbitControls
        target={[0, 1.15, 0]}
        enableZoom={false}
        enablePan={false}
        minPolarAngle={0.9}
        maxPolarAngle={1.75}
        autoRotate={running && !reduced}
        autoRotateSpeed={0.8}
        makeDefault
      />
    </Canvas>
    </div>
  );
}
