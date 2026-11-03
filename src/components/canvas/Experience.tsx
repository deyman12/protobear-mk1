import { Suspense, useEffect, useMemo, useState } from "react";
import { Canvas } from "@react-three/fiber";
import * as THREE from "three";
import { getCharacter } from "@/content/characters";
import { useAdaptiveQuality } from "@/hooks/useAdaptiveQuality";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { useScrollProgress } from "@/hooks/useScrollProgress";
import { CameraRig } from "./CameraRig";
import { EnvironmentRig } from "./EnvironmentRig";
import { EnvironmentDecor } from "./EnvironmentDecor";
import { ViewDecor } from "./ViewDecor";
import { useViewMode } from "@/state/showcase";
import { Lights } from "./Lights";
import { Protobear } from "./Protobear";
import { ParticleField } from "./ParticleField";
import { DebrisField } from "./DebrisField";
import { Atmosphere } from "./Atmosphere";
import { HoloPanels } from "./HoloPanels";
import { CyberSymbols } from "./CyberSymbols";

const DPR_BY_QUALITY = { low: 1, medium: 1.4, high: 1.85 } as const;

export function Experience() {
  const quality = useAdaptiveQuality();
  const reduced = useReducedMotion();
  const scroll = useScrollProgress();
  const view = useViewMode();
  // fullscreen arcade games set body[data-arcade-open] — freeze the backdrop
  // while one is open (audit 06: wasted GPU behind an opaque overlay)
  const [arcadeOpen, setArcadeOpen] = useState(false);

  useEffect(() => {
    const sync = () => setArcadeOpen(document.body.dataset.arcadeOpen === "1");
    sync();
    const obs = new MutationObserver(sync);
    obs.observe(document.body, { attributes: true, attributeFilter: ["data-arcade-open"] });
    return () => obs.disconnect();
  }, []);

  const dpr = useMemo(() => {
    const max = DPR_BY_QUALITY[quality];
    return [Math.min(window.devicePixelRatio, 1), max] as [number, number];
  }, [quality]);

  // entrance fade of the whole canvas, remount-safe
  useEffect(() => {
    document.documentElement.style.setProperty("--canvas-ready", "1");
    return () => {
      document.documentElement.style.setProperty("--canvas-ready", "0");
    };
  }, []);

  return (
    <Canvas
      className="!fixed inset-0"
      dpr={dpr}
      gl={{
        antialias: quality !== "low",
        alpha: false,
        powerPreference: "high-performance",
        toneMapping: THREE.ACESFilmicToneMapping,
      }}
      shadows={quality !== "low"}
      frameloop={reduced || arcadeOpen ? "demand" : "always"}
    >
      <color attach="background" args={["#08090c"]} />
      <fog attach="fog" args={["#0a0d12", 14, 46]} />

      <Suspense fallback={null}>
        <EnvironmentRig />
        <EnvironmentDecor reduced={reduced} quality={quality} />
        <ViewDecor view={view} reduced={reduced} />
        <Lights quality={quality} reduced={reduced} />
        <Atmosphere />
        {/* grounding blob — soft contact shadow under the operative */}
        <ContactShadow />
        {/* the backdrop always shows the operative, WARBEAR MK1 — variants live
            in the Sentinel Archive */}
        <Protobear character={getCharacter("warbear")} reduced={reduced} />
        <HoloPanels quality={quality} />
        <CyberSymbols />
        <ParticleField quality={quality} reduced={reduced} />
        <DebrisField quality={quality} reduced={reduced} />
        <CameraRig scroll={scroll} reduced={reduced} />
      </Suspense>
    </Canvas>
  );
}

/** Soft radial contact shadow grounding the character (audit: floating-void fix,
 *  deliberately subtle to preserve the void aesthetic). */
function ContactShadow() {
  const texture = useMemo(() => {
    const cv = document.createElement("canvas");
    cv.width = cv.height = 128;
    const ctx2d = cv.getContext("2d")!;
    const g = ctx2d.createRadialGradient(64, 64, 6, 64, 64, 64);
    g.addColorStop(0, "rgba(0,0,0,0.6)");
    g.addColorStop(0.55, "rgba(0,0,0,0.28)");
    g.addColorStop(1, "rgba(0,0,0,0)");
    ctx2d.fillStyle = g;
    ctx2d.fillRect(0, 0, 128, 128);
    return new THREE.CanvasTexture(cv);
  }, []);
  useEffect(() => () => texture.dispose(), [texture]);
  return (
    <mesh position={[0, -0.64, 0.05]} rotation={[-Math.PI / 2, 0, 0]}>
      <planeGeometry args={[2.7, 2.2]} />
      <meshBasicMaterial map={texture} transparent depthWrite={false} />
    </mesh>
  );
}
