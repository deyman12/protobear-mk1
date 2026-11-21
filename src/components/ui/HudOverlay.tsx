import { useEffect, useState } from "react";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { THREATS, USERNAME } from "@/lib/constants";

/** Persistent corner HUD framing the 3D viewport — now alive: telemetry, ticker, clock. */
export function HudOverlay() {
  const reduced = useReducedMotion();
  const [pkts, setPkts] = useState(842);
  const [uptime, setUptime] = useState(0);
  const [tick, setTick] = useState(0);

  useEffect(() => {
    if (reduced) return;
    const t1 = window.setInterval(() => {
      setPkts(760 + Math.floor(Math.random() * 640));
      setUptime((u) => u + 2);
    }, 2000);
    const t2 = window.setInterval(() => setTick((v) => v + 1), 5200);
    return () => {
      window.clearInterval(t1);
      window.clearInterval(t2);
    };
  }, [reduced]);

  const threat = THREATS[tick % THREATS.length];
  const mm = String(Math.floor(uptime / 60)).padStart(2, "0");
  const ss = String(uptime % 60).padStart(2, "0");

  return (
    <div className="pointer-events-none fixed inset-0 z-30 select-none font-mono text-[10px] tracking-[0.25em] text-cyan/70">
      {/* corner brackets */}
      <span className="absolute left-4 top-4 h-6 w-6 border-l border-t border-cyan/40" />
      <span className="absolute right-4 top-4 h-6 w-6 border-r border-t border-cyan/40" />
      <span className="absolute bottom-4 left-4 h-6 w-6 border-b border-l border-cyan/40" />
      <span className="absolute bottom-4 right-4 h-6 w-6 border-b border-r border-cyan/40" />

      {!reduced && (
        <>
          {/* centred chrome is desktop-only, and sits below the bar: at top-4 it
              overlapped PROFILE/ARCADE/ARCHIVE at ≥1280 px (measured 39-61 × 5 px) */}
          <span className="absolute left-1/2 top-[76px] hidden -translate-x-1/2 text-amber/70 sm:block">◈ OPTICAL FEED // LIVE ◈</span>

          {/* live telemetry — tucked under the nav so it never collides with DEPLOY */}
          <span className="absolute right-12 top-[76px] text-right leading-4 text-white/55">
            <span className="block text-cyan/60">{pkts.toLocaleString("en-US")} PKT/S</span>
            <span className="block">SESSION {mm}:{ss}</span>
          </span>

          {/* threat ticker — desktop only (collides with the channel tag on mobile) */}
          <span
            key={tick}
            className="pb-ticker absolute bottom-4 left-12 hidden text-white/60 sm:block"
          >
            <span style={{ color: threat.severity === "CRITICAL" ? "#ff5b5b" : "rgb(var(--pb-amber))" }}>▲</span>{" "}
            {threat.id} <span className="text-cyan/70">{threat.name}</span> — {threat.status.toLowerCase()} ·{" "}
            <span className="text-white/55">MK1 ON IT</span>
          </span>

          <span className="absolute bottom-4 left-1/2 hidden -translate-x-1/2 text-white/55 sm:block">
            {USERNAME} // SECURE CHANNEL
          </span>
        </>
      )}
    </div>
  );
}
