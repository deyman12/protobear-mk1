import { useEffect, useState } from "react";
import { MouseProvider } from "@/hooks/useMouse";
import { Experience } from "@/components/canvas/Experience";
import { CanvasErrorBoundary } from "@/components/ui/CanvasErrorBoundary";
import { BootSequence } from "@/components/ui/BootSequence";
import { CustomCursor } from "@/components/ui/CustomCursor";
import { useContextMenu } from "@/components/ui/GridCommands";
import { showcaseStore } from "@/state/showcase";
import { AchievementToasts } from "@/components/ui/AchievementToasts";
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
import { FinalSection } from "@/components/sections/FinalSection";
import { Footer } from "@/components/sections/Footer";

export default function App() {
  const [ready, setReady] = useState(false);
  // first visit of the session gets the cold boot; afterwards straight in
  const [canvasKey, setCanvasKey] = useState(0);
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
      <div className="relative min-h-screen bg-void text-white/90">
        {/* Fixed 3D backdrop — content scrolls above it */}
        <div
          aria-hidden="true"
          className={`fixed inset-0 -z-0 transition-opacity duration-1000 ${ready ? "opacity-100" : "opacity-0"}`}
        >
          <CanvasErrorBoundary
            onError={() => {
              console.warn("[PROTOBEAR] remounting the 3D backdrop in 2.5s…");
              window.setTimeout(() => setCanvasKey((k) => k + 1), 2500);
            }}
          >
            <Experience key={canvasKey} />
          </CanvasErrorBoundary>
        </div>

        <HudOverlay />
        <Nav />
        {booted && <PixelBearLayer />}

        {/* first impression: PROTOBEAR OS cold boot (session-once, audio gate) */}
        {!booted && <BootSequence onComplete={() => setBooted(true)} />}
        <AchievementToasts />
        <CustomCursor />
        {menu}

        {/* Foreground scrollable content */}
        <main className="relative z-10">
          <Hero />
          <MissionControl />
          <ThreatIntelligence />
          <CharacterProfile />
          <Arcade />
          <SentinelArchive />
          <FinalSection />
          <Footer />
        </main>
      </div>
    </MouseProvider>
  );
}
