import { useEffect, useState } from "react";
import { MouseProvider } from "@/hooks/useMouse";
import { Experience } from "@/components/canvas/Experience";
import { Nav } from "@/components/ui/Nav";
import { HudOverlay } from "@/components/ui/HudOverlay";
import { Hero } from "@/components/sections/Hero";
import { MissionControl } from "@/components/sections/MissionControl";
import { ThreatIntelligence } from "@/components/sections/ThreatIntelligence";
import { CharacterProfile } from "@/components/sections/CharacterProfile";
import { FinalSection } from "@/components/sections/FinalSection";
import { Footer } from "@/components/sections/Footer";

export default function App() {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setReady(true), 200);
    return () => clearTimeout(t);
  }, []);

  return (
    <MouseProvider>
      <div className="relative min-h-screen bg-void text-white/90">
        {/* Fixed 3D backdrop — content scrolls above it */}
        <div className={`fixed inset-0 -z-0 transition-opacity duration-1000 ${ready ? "opacity-100" : "opacity-0"}`}>
          <Experience />
        </div>

        <HudOverlay />
        <Nav />

        {/* Foreground scrollable content */}
        <main className="relative z-10">
          <Hero />
          <MissionControl />
          <ThreatIntelligence />
          <CharacterProfile />
          <FinalSection />
          <Footer />
        </main>
      </div>
    </MouseProvider>
  );
}
