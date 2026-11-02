import { useReducedMotion } from "@/hooks/useReducedMotion";
import { USERNAME } from "@/lib/constants";

/** Persistent corner HUD framing the 3D viewport. Purely decorative but functional (live clock + fps-free). */
export function HudOverlay() {
  const reduced = useReducedMotion();

  return (
    <div className="pointer-events-none fixed inset-0 z-30 select-none font-mono text-[10px] tracking-[0.25em] text-cyan/70">
      {/* corner brackets */}
      <span className="absolute left-4 top-4 h-6 w-6 border-l border-t border-cyan/40" />
      <span className="absolute right-4 top-4 h-6 w-6 border-r border-t border-cyan/40" />
      <span className="absolute bottom-4 left-4 h-6 w-6 border-b border-l border-cyan/40" />
      <span className="absolute bottom-4 right-4 h-6 w-6 border-b border-r border-cyan/40" />

      {!reduced && (
        <>
          <span className="absolute left-1/2 top-4 -translate-x-1/2 text-amber/70">◈ OPTICAL FEED // LIVE ◈</span>
          <span className="absolute bottom-4 left-1/2 -translate-x-1/2 text-white/40">
            {USERNAME} // SECURE CHANNEL
          </span>
        </>
      )}
    </div>
  );
}
