import { useEffect, useRef, useState } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { Protobear } from "./Protobear";
import { CHARACTERS } from "@/content/characters";
import { useReducedMotion } from "@/hooks/useReducedMotion";

/**
 * MK0 hologram — the prototype that came before MK1, still walking the Grid.
 *
 * Restraint-first (the anti-slop line): appears at most once per session,
 * 70–110 s in, stands at the hangar edge for ~9 s as a flickering translucent
 * cyan ghost, then dissolves. No UI, no toast, no achievement, no sound.
 * Skipped entirely under reduced-motion. If you never notice it, that's fine.
 */

const KEY = "pbmk1:mk0-seen";

export function MK0Cameo() {
  const reduced = useReducedMotion();
  const [phase, setPhase] = useState<"waiting" | "visible" | "gone">("waiting");
  const opacity = useRef(0);

  // QA hook — always mounted so the cameo can be forced from any phase
  useEffect(() => {
    (window as unknown as Record<string, unknown>).__pbMK0Force = () => setPhase("visible");
    return () => {
      delete (window as unknown as Record<string, unknown>).__pbMK0Force;
    };
  }, []);

  // natural trigger: once per session, 70–110 s in (reduced-motion never sees it)
  useEffect(() => {
    if (reduced) return;
    let seen = false;
    try {
      seen = sessionStorage.getItem(KEY) === "1";
      sessionStorage.setItem(KEY, "1");
    } catch {
      /* private mode — allow the cameo anyway */
    }
    if (seen) return;
    const t = window.setTimeout(() => setPhase("visible"), 70_000 + Math.random() * 40_000);
    return () => window.clearTimeout(t);
  }, [reduced]);

  useEffect(() => {
    (window as unknown as Record<string, unknown>).__pbMK0Phase = phase;
    return () => {
      delete (window as unknown as Record<string, unknown>).__pbMK0Phase;
    };
  }, [phase]);

  useEffect(() => {
    if (phase !== "visible") return;
    const end = window.setTimeout(() => setPhase("gone"), 9000);
    return () => window.clearTimeout(end);
  }, [phase]);

  // hologram material treatment once the procedural bear mounts
  const bearReady = useRef<THREE.Group>(null);
  useEffect(() => {
    if (phase === "waiting" || phase === "gone") return;
    const root = bearReady.current;
    if (!root) return;
    root.traverse((o) => {
      const mesh = o as THREE.Mesh;
      if (!mesh.isMesh) return;
      mesh.castShadow = false;
      mesh.receiveShadow = false;
      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      for (const m of mats) {
        const mat = m as THREE.MeshStandardMaterial;
        mat.transparent = true;
        mat.depthWrite = false;
        mat.emissive = new THREE.Color(0.3, 0.95, 1.0);
        mat.emissiveIntensity = 1.6;
      }
    });
  }, [phase]);

  useFrame((state, dt) => {
    if (phase !== "visible") return;
    const root = bearReady.current;
    if (!root) return;
    // flicker: hologram interference, never a steady glow
    const target = 0.5 + Math.abs(Math.sin(state.clock.elapsedTime * 2.1)) * 0.08
      + (Math.random() < 0.02 ? 0.24 : 0);
    opacity.current = opacity.current + (target - opacity.current) * Math.min(1, dt * 6);
    root.traverse((o) => {
      const mesh = o as THREE.Mesh;
      if (!mesh.isMesh) return;
      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      for (const m of mats) {
        const mat = m as THREE.MeshStandardMaterial;
        mat.opacity = opacity.current;
      }
    });
    // slow hover drift — the MK0 unit never learned to stand still
    root.position.y = Math.sin(state.clock.elapsedTime * 0.9) * 0.03;
  });

  if (phase !== "visible") return null;

  return (
    <group ref={bearReady} position={[-1.85, 0, 0.85]} rotation-y={0.45} scale={1.0}>
      <Protobear character={CHARACTERS[0]} reduced={reduced} />
    </group>
  );
}
