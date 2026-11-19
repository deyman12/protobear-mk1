import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { Canvas } from "@react-three/fiber";
import * as THREE from "three";
import { getCharacter } from "@/content/characters";
import { audio } from "@/audio/miniAudio";
import { useEnvironmentSelection } from "@/state/showcase";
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
import { ProtobearGLB } from "./ProtobearGLB";
import { MK0Cameo } from "./MK0Cameo";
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
  // environment ambience — starts once audio is unlocked, cross-fades per theme
  const environment = useEnvironmentSelection();
  useEffect(() => {
    const mode = environment.id === "frost-zone"
      ? "frost"
      : environment.id === "shadow-domain"
        ? "shadow"
        : environment.id === "titan-forge"
          ? "forge"
          : "grid";
    // Always record the bed, even while muted: startAmbience() stores the mode
    // and setMuted(false) restarts it. Skipping this while muted is what made
    // "mute → change sector → unmute" restore the old sector's bed (AUDIO-001).
    audio.startAmbience(mode);
    return () => audio.stopAmbience();
  }, [environment.id]);

  // WebGL context-loss watchdog state (see effect below)
  const [glLost, setGlLost] = useState(false);
  const [canvasKey, setCanvasKey] = useState(0);
  const restoreTimer = useRef<number | null>(null);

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

  // WebGL context-loss watchdog — browsers can drop a context under memory
  // pressure (long sessions, many HMR reloads, GPU switching). preventDefault
  // keeps three's resources alive for an automatic restore; if the context
  // does not come back within 3 seconds, the canvas remounts fresh.
  useEffect(() => {
    const canvas = document.querySelector("canvas");
    if (!canvas) return;
    const onLost = (e: Event) => {
      e.preventDefault();
      setGlLost(true);
      restoreTimer.current = window.setTimeout(() => {
        setCanvasKey((k) => k + 1);
        setGlLost(false);
      }, 3000);
    };
    const onRestored = () => {
      if (restoreTimer.current) window.clearTimeout(restoreTimer.current);
      setGlLost(false);
    };
    canvas.addEventListener("webglcontextlost", onLost);
    canvas.addEventListener("webglcontextrestored", onRestored);
    return () => {
      canvas.removeEventListener("webglcontextlost", onLost);
      canvas.removeEventListener("webglcontextrestored", onRestored);
      if (restoreTimer.current) window.clearTimeout(restoreTimer.current);
    };
  }, [canvasKey]);

  return (
    <>
      {glLost && (
        <div className="pointer-events-none fixed left-1/2 top-16 z-40 -translate-x-1/2 rounded border border-amber/50 bg-void/80 px-4 py-1.5 font-mono text-[10px] tracking-[0.3em] text-amber">
          RENDERER REBUILDING…
        </div>
      )}
      <Canvas onCreated={({ gl }) => {
          (window as unknown as Record<string, unknown>).__pbRendererBG = gl;
        }}
        key={canvasKey}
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

      {glLost && (
        <div className="pointer-events-none absolute left-1/2 top-16 -translate-x-1/2 rounded border border-amber/50 bg-void/80 px-4 py-1.5 font-mono text-[10px] tracking-[0.3em] text-amber">
          RENDERER REBUILDING…
        </div>
      )}
      <Suspense fallback={null}>
        <EnvironmentRig />
        <EnvironmentDecor reduced={reduced} quality={quality} />
        <ViewDecor view={view} reduced={reduced} />
        <Lights quality={quality} reduced={reduced} />
        <Atmosphere />
        {/* grounding blob — soft contact shadow under the operative */}
        <ContactShadow />
        {/* the backdrop always shows the operative, WARBEAR MK1 — variants live
            in the Sentinel Archive. The authored GLB (Blender pipeline) renders
            once streamed; the procedural build covers the load window */}
        <Suspense fallback={<Protobear character={getCharacter("warbear")} reduced={reduced} />}>
          <ProtobearGLB character={getCharacter("warbear")} reduced={reduced} />
        </Suspense>
        {/* MK0 — the prototype, seen once per session if you're paying attention */}
        <MK0Cameo />
        <HoloPanels quality={quality} />
        <CyberSymbols />
        <ParticleField quality={quality} reduced={reduced} />
        <DebrisField quality={quality} reduced={reduced} />
        <CameraRig scroll={scroll} reduced={reduced} />
        </Suspense>
      </Canvas>
    </>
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
