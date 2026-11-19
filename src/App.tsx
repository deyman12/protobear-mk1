import { useCallback, useEffect, useRef, useState } from "react";
import { MotionConfig } from "framer-motion";
import { MouseProvider } from "@/hooks/useMouse";
import { Experience } from "@/components/canvas/Experience";
import { CanvasErrorBoundary } from "@/components/ui/CanvasErrorBoundary";
import { BootSequence } from "@/components/ui/BootSequence";
import { CustomCursor } from "@/components/ui/CustomCursor";
import { useContextMenu } from "@/components/ui/GridCommands";
import { showcaseStore } from "@/state/showcase";
import { AchievementToasts } from "@/components/ui/AchievementToasts";
import { LiveRegion } from "@/components/ui/LiveRegion";
import { achievementStore } from "@/state/achievements";
import { useEnvironmentSelection } from "@/state/showcase";
import { Nav } from "@/components/ui/Nav";
import { HudOverlay } from "@/components/ui/HudOverlay";
import { PixelBearLayer } from "@/components/mascot/PixelBearLayer";
import { Hero } from "@/components/sections/Hero";
import { MissionControl } from "@/components/sections/MissionControl";
import { ThreatIntelligence } from "@/components/sections/ThreatIntelligence";
import { CharacterProfile } from "@/components/sections/CharacterProfile";
import { Arcade } from "@/components/arcade/Arcade";
import { SentinelArchive } from "@/components/sections/SentinelArchive";
import { FieldManual } from "@/components/sections/FieldManual";
import { FinalSection } from "@/components/sections/FinalSection";
import { Footer } from "@/components/sections/Footer";
import { OSDesktop } from "@/os/OSDesktop";

type ShellMode = "os" | "scroll";

function initialMode(): ShellMode {
  try {
    return localStorage.getItem("pbmk1:mode") === "scroll" ? "scroll" : "os";
  } catch {
    return "os";
  }
}

export default function App() {
  const [ready, setReady] = useState(false);
  // first visit of the session gets the cold boot; afterwards straight in
  const [canvasKey, setCanvasKey] = useState(0);
  // A transient GPU failure gets two automatic retries. After that the page
  // keeps its static aurora instead of flashing a dead canvas forever.
  const failures = useRef(0);
  const onCanvasError = useCallback(() => {
    if (failures.current >= 2) return;
    failures.current += 1;
    console.warn("[PROTOBEAR] remounting the 3D backdrop…");
    window.setTimeout(() => setCanvasKey((k) => k + 1), 1800);
  }, []);
  // PROTOBEAR OS desktop is the primary shell; the scroll page is the escape hatch
  const [mode, setMode] = useState<ShellMode>(initialMode);
  const [booted, setBooted] = useState(() => {
    try {
      return sessionStorage.getItem("pbmk1:booted") === "1";
    } catch {
      return false;
    }
  });
  // the selected SECTOR THEME drives the whole site's accent palette (CSS vars)
  const environment = useEnvironmentSelection();

  useEffect(() => {
    document.documentElement.dataset.theme = environment.id;
  }, [environment.id]);

  // OS mode owns the viewport (windows scroll internally); scroll mode restores the page flow
  useEffect(() => {
    try {
      localStorage.setItem("pbmk1:mode", mode);
    } catch {
      /* private mode */
    }
    const root = document.getElementById("root");
    if (root) root.style.overflowY = mode === "os" ? "hidden" : "";
    document.body.style.overflow = mode === "os" ? "hidden" : "";
    if (mode === "os") window.scrollTo(0, 0);
    return () => {
      if (root) root.style.overflowY = "";
      document.body.style.overflow = "";
    };
  }, [mode]);

  useEffect(() => {
    const t = setTimeout(() => setReady(true), 200);
    return () => clearTimeout(t);
  }, []);

  // returning visitor detection (REGULAR achievement) — counts across sessions
  useEffect(() => {
    try {
      const visits = Number(localStorage.getItem("pbmk1:visits") ?? "0") + 1;
      localStorage.setItem("pbmk1:visits", String(visits));
      if (visits >= 2) achievementStore.unlock("regular");
    } catch {
      /* private mode */
    }
  }, []);

  // for the operatives who open devtools
  useEffect(() => {
    console.log(
      "%c PROTOBEAR MK1 %c\n%ccall me if the grid gets loud. %c\n%c> grid://protobear.mk1 — unauthorized cuteness detected.",
      "background:#3ef0ff;color:#08090c;font-weight:bold;padding:2px 6px;",
      "",
      "color:#ffb347;",
      "",
      "color:#3ef0ff;",
    );
  }, []);

  const { menu } = useContextMenu((v) => showcaseStore.setView(v));

  return (
    <MouseProvider>
      {/* Framer Motion animations honour the OS reduced-motion setting instead
          of running regardless (audit A11Y-005). Opacity changes stay. */}
      <MotionConfig reducedMotion="user">
      <div className="relative min-h-screen bg-void text-white/90">
        <LiveRegion />
        {/* Fixed 3D backdrop — content scrolls above it */}
        <div
          aria-hidden="true"
          className={`fixed inset-0 -z-0 transition-opacity duration-1000 ${ready ? "opacity-100" : "opacity-0"}`}
        >
          <CanvasErrorBoundary resetKey={canvasKey} onError={onCanvasError}>
            <Experience key={canvasKey} />
          </CanvasErrorBoundary>
        </div>

        {/* the scroll-page HUD chrome belongs to the scroll shell only —
            the OS taskbar carries status in desktop mode */}
        {mode === "scroll" && <HudOverlay />}
        {mode === "scroll" && <Nav onEnterOS={() => setMode("os")} />}
        {booted && <PixelBearLayer />}

        {/* first impression: PROTOBEAR OS cold boot (session-once, audio gate) */}
        {!booted && <BootSequence onComplete={() => setBooted(true)} />}
        <AchievementToasts />
        <CustomCursor />
        {menu}

        {booted && mode === "os" ? (
          // PROTOBEAR OS: sections become draggable apps over the same world
          // (mounted only after boot so the boot-skip Escape can't hit the
          // desktop's close-focused-window hotkey)
          <OSDesktop onScrollMode={() => setMode("scroll")} />
        ) : booted ? (
          /* Foreground scrollable content — the classic page */
          <main className="relative z-10">
            <Hero />
            <MissionControl />
            <ThreatIntelligence />
            <CharacterProfile />
            <Arcade />
            <SentinelArchive />
            <FieldManual />
            <FinalSection />
            <Footer />
          </main>
        ) : null}
      </div>
      </MotionConfig>
    </MouseProvider>
  );
}
