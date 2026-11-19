import { useEffect, useRef, useState } from "react";
import { useCursorMode } from "@/state/uiPrefs";

/**
 * Custom operative cursor — an instant dot (never lags the hand) with a
 * trailing reticle ring that eases behind it. Expands over anything
 * interactive. Desktop pointers only; disabled for reduced motion.
 */
export function CustomCursor() {
  const dotRef = useRef<HTMLDivElement>(null);
  const ringRef = useRef<HTMLDivElement>(null);
  const cursorMode = useCursorMode();
  const [enabled, setEnabled] = useState(false);
  const [hot, setHot] = useState(false);
  const [down, setDown] = useState(false);

  useEffect(() => {
    const fine = window.matchMedia("(pointer: fine)").matches;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    // SETTINGS can hand the native pointer back — the decorative crosshair is
    // never the only way to find the cursor.
    if (!fine || cursorMode === "system") return;
    setEnabled(true);
    document.documentElement.style.cursor = "none";

    const pos = { x: innerWidth / 2, y: innerHeight / 2 };
    const ring = { x: pos.x, y: pos.y };
    let raf = 0;

    const onMove = (e: PointerEvent) => {
      pos.x = e.clientX;
      pos.y = e.clientY;
      const el = document.elementFromPoint(e.clientX, e.clientY);
      const interactive = !!el?.closest("button, a, input, [data-bear-card], [role='button']");
      setHot(interactive);
    };
    const onDown = () => setDown(true);
    const onUp = () => setDown(false);

    const loop = () => {
      raf = requestAnimationFrame(loop);
      // dot is exact; ring eases
      ring.x += (pos.x - ring.x) * (reduced ? 1 : 0.22);
      ring.y += (pos.y - ring.y) * (reduced ? 1 : 0.22);
      if (dotRef.current) dotRef.current.style.transform = `translate3d(${pos.x}px, ${pos.y}px, 0)`;
      if (ringRef.current) ringRef.current.style.transform = `translate3d(${ring.x}px, ${ring.y}px, 0)`;
    };
    raf = requestAnimationFrame(loop);

    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("pointerdown", onDown);
    window.addEventListener("pointerup", onUp);
    return () => {
      cancelAnimationFrame(raf);
      document.documentElement.style.cursor = "";
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerdown", onDown);
      window.removeEventListener("pointerup", onUp);
    };
  }, [cursorMode]);

  if (!enabled || cursorMode === "system") return null;

  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 z-[90]">
      {/* trailing reticle ring */}
      <div
        ref={ringRef}
        className={`absolute left-0 top-0 will-change-transform transition-[width,height,opacity] duration-150 ${
          hot ? "opacity-100" : "opacity-70"
        }`}
      >
        <div
          className={`-translate-x-1/2 -translate-y-1/2 rounded-full border transition-all duration-150 ${
            hot ? "h-11 w-11 border-cyan/80" : "h-6 w-6 border-white/40"
          } ${down ? "scale-75" : ""}`}
          style={{ boxShadow: hot ? "0 0 18px rgb(var(--pb-cyan) / 0.35)" : "none" }}
        >
          {/* reticle ticks */}
          <span className={`absolute left-1/2 top-0 h-1.5 w-px -translate-x-1/2 ${hot ? "bg-cyan" : "bg-white/50"}`} />
          <span className={`absolute left-1/2 bottom-0 h-1.5 w-px -translate-x-1/2 ${hot ? "bg-cyan" : "bg-white/50"}`} />
          <span className={`absolute top-1/2 left-0 w-1.5 h-px -translate-y-1/2 ${hot ? "bg-cyan" : "bg-white/50"}`} />
          <span className={`absolute top-1/2 right-0 w-1.5 h-px -translate-y-1/2 ${hot ? "bg-cyan" : "bg-white/50"}`} />
        </div>
      </div>
      {/* exact dot */}
      <div ref={dotRef} className="absolute left-0 top-0 will-change-transform">
        <div className="-translate-x-1/2 -translate-y-1/2 h-1.5 w-1.5 rounded-full bg-cyan shadow-[0_0_8px_rgb(var(--pb-cyan)/0.9)]" />
      </div>
    </div>
  );
}
