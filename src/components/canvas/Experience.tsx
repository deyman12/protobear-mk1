import { Suspense, useEffect, useMemo } from "react";
import { Canvas } from "@react-three/fiber";
import * as THREE from "three";
import { getCharacter } from "@/content/characters";
import { useAdaptiveQuality } from "@/hooks/useAdaptiveQuality";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { useScrollProgress } from "@/hooks/useScrollProgress";
import { CameraRig } from "./CameraRig";
import { EnvironmentRig } from "./EnvironmentRig";
import { EnvironmentDecor } from "./EnvironmentDecor";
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
      frameloop={reduced ? "demand" : "always"}
    >
      <color attach="background" args={["#08090c"]} />
      <fog attach="fog" args={["#0a0d12", 14, 46]} />

      <Suspense fallback={null}>
        <EnvironmentRig />
        <EnvironmentDecor reduced={reduced} quality={quality} />
        <Lights quality={quality} reduced={reduced} />
        <Atmosphere />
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
