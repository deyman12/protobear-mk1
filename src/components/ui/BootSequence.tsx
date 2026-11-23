import { useCallback, useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { audio } from "@/audio/miniAudio";
import { achievementStore } from "@/state/achievements";
import { useReducedMotion } from "@/hooks/useReducedMotion";

/**
 * PROTOBEAR OS boot sequence — the site's opening beat and the audio-unlock
 * moment (the ENTER gate is a user gesture, so the AudioContext can start).
 * Shown once per browser session (App owns the flag); ESC or the skip link
 * bypasses everything. Reduced motion: compact instant version.
 */

const BOOT_KEY = "pbmk1:booted";

const LINES: { text: string; delay?: number; tone?: "cyan" | "amber" | "dim" }[] = [
  { text: "PROTOBEAR OS v1.0 — COLD BOOT", delay: 250, tone: "amber" },
  { text: "memory check ............ 640K OK (plenty)", delay: 260 },
  { text: "mounting grid://protobear.mk1", delay: 300 },
  { text: "loading fur shader ......... OK", delay: 240 },
  { text: "calibrating visor .......... 340°", delay: 260 },
  { text: "arming AK-CYBER ............ SAFE", delay: 280 },
  { text: "sniffing for threats ....... 4 FOUND", delay: 300, tone: "cyan" },
  { text: "honey reserve .............. FULL", delay: 240, tone: "dim" },
  { text: "SENTINEL MK1 ............... ONLINE", delay: 420, tone: "amber" },
];

const toneClass = (tone?: string) =>
  tone === "amber" ? "text-amber" : tone === "cyan" ? "text-cyan" : tone === "dim" ? "text-white/55" : "text-white/55";

/** Living backdrop for the boot: drifting stars + a slow radar sweep, so the
 *  cold boot happens IN the Grid instead of on a dead black screen. */
function BootBackdrop({ reduced }: { reduced: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const cv = ref.current;
    if (!cv) return;
    const ctx = cv.getContext("2d")!;
    let raf = 0;
    let t = 0;
    const stars = Array.from({ length: 110 }, () => ({
      x: Math.random(),
      y: Math.random(),
      s: 0.5 + Math.random() * 1.4,
      ph: Math.random() * 6.28,
      sp: 0.02 + Math.random() * 0.05,
    }));
    const resize = () => {
      cv.width = window.innerWidth;
      cv.height = window.innerHeight;
    };
    resize();
    window.addEventListener("resize", resize);

    const loop = () => {
      raf = requestAnimationFrame(loop);
      const w = cv.width;
      const h = cv.height;
      t += 0.016;
      ctx.clearRect(0, 0, w, h);

      // drifting stars
      for (const st of stars) {
        const a = 0.12 + 0.16 * (0.5 + 0.5 * Math.sin(t * 1.4 + st.ph));
        ctx.fillStyle = `rgba(62,240,255,${a.toFixed(3)})`;
        ctx.fillRect(st.x * w, ((((st.y - t * st.sp) % 1) + 1) % 1) * h, st.s, st.s);
      }

      // radar rings + sweep behind the log
      const cx = w / 2;
      const cy = h * 0.44;
      ctx.strokeStyle = "rgba(62,240,255,0.07)";
      ctx.lineWidth = 1;
      for (const r of [110, 190, 270]) {
        ctx.beginPath();
        ctx.arc(cx, cy, r + Math.sin(t * 0.6) * 4, 0, Math.PI * 2);
        ctx.stroke();
      }
      if (!reduced) {
        const ang = t * 0.9;
        const grad = ctx.createConicGradient?.(ang, cx, cy);
        if (grad) {
          grad.addColorStop(0, "rgba(62,240,255,0.10)");
          grad.addColorStop(0.12, "rgba(62,240,255,0)");
          grad.addColorStop(1, "rgba(62,240,255,0)");
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(cx, cy, 270, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.strokeStyle = "rgba(62,240,255,0.16)";
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(cx + Math.cos(ang) * 270, cy + Math.sin(ang) * 270);
        ctx.stroke();
      }
    };
    raf = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
    };
  }, [reduced]);

  return <canvas ref={ref} aria-hidden className="pointer-events-none absolute inset-0 h-full w-full" />;
}

export function BootSequence({ onComplete }: { onComplete: () => void }) {
  const reduced = useReducedMotion();
  const [doneLines, setDoneLines] = useState<string[]>(() =>
    reduced ? LINES.map((l) => l.text) : [],
  );
  const [current, setCurrent] = useState("");
  const [leaving, setLeaving] = useState(false);
  const timers = useRef<number[]>([]);
  const enterRef = useRef<HTMLButtonElement>(null);
  const skipRef = useRef<HTMLButtonElement>(null);

  const finish = useCallback(() => {
    try {
      sessionStorage.setItem(BOOT_KEY, "1");
    } catch {
      /* private mode */
    }
    audio.init();
    audio.play("chime");
    achievementStore.unlock("operative-online");
    setLeaving(true);
    window.setTimeout(onComplete, 620);
  }, [onComplete]);

  // typewriter: complete lines land in doneLines, the active one types into `current`
  useEffect(() => {
    if (reduced) return;
    let cancelled = false;
    let line = 0;
    let char = 0;

    const step = () => {
      if (cancelled) return;
      const entry = LINES[line];
      if (!entry) return;
      char += 3;
      if (char >= entry.text.length) {
        setDoneLines((d) => [...d, entry.text]);
        setCurrent("");
        line += 1;
        char = 0;
        if (line < LINES.length) {
          timers.current.push(window.setTimeout(step, LINES[line].delay ?? 240));
        }
      } else {
        setCurrent(entry.text.slice(0, char));
        timers.current.push(window.setTimeout(step, 24));
      }
    };

    timers.current.push(window.setTimeout(step, LINES[0].delay ?? 240));
    return () => {
      cancelled = true;
      timers.current.forEach((t) => window.clearTimeout(t));
      timers.current = [];
    };
  }, [reduced]);

  // ESC / Enter skips once the sequence is running. Tab stays inside the
  // modal instead of falling through to the browser chrome.
  useEffect(() => {
    if (leaving) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" || e.key === "Enter") finish();
      if (e.key !== "Tab") return;
      const dialog = document.querySelector('[role="dialog"][aria-label="PROTOBEAR OS boot sequence"]');
      if (!dialog) return;
      const items = [...dialog.querySelectorAll<HTMLElement>("button:not([disabled])")].filter(
        (el) => el.offsetParent !== null,
      );
      if (!items.length) return;
      const first = items[0];
      const last = items[items.length - 1];
      const active = document.activeElement;
      if (!e.shiftKey && (active === last || !dialog.contains(active))) {
        e.preventDefault();
        first.focus();
      } else if (e.shiftKey && (active === first || !dialog.contains(active))) {
        e.preventDefault();
        last.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [leaving, finish]);

  // Reduced motion never runs the typewriter, so readiness must come from the
  // preference itself — otherwise the boot sits at 0% with no way in except
  // SKIP (found in the 2026-11-23 release audit).
  const ready = reduced || doneLines.length >= LINES.length;

  // Move focus into the dialog so keyboard and screen-reader users are inside
  // the boot sequence rather than on the page behind it (audit A11Y-007).
  useEffect(() => {
    if (ready) enterRef.current?.focus();
    else skipRef.current?.focus();
  }, [ready]);
  const progress = reduced
    ? 1
    : Math.min(1, doneLines.length / LINES.length + (current ? 0.5 / LINES.length : 0));

  return (
    <motion.div
      key="boot"
      aria-modal="true"
      role="dialog"
      aria-label="PROTOBEAR OS boot sequence"
      className={`fixed inset-0 z-[80] flex flex-col bg-void font-mono ${leaving ? "pointer-events-none" : ""}`}
      onClick={() => ready && finish()}
    >
      {/* corner brackets */}
      <span className="absolute left-4 top-4 h-6 w-6 border-l border-t border-cyan/40" />
      <span className="absolute right-4 top-4 h-6 w-6 border-r border-t border-cyan/40" />
      <span className="absolute bottom-4 left-4 h-6 w-6 border-b border-l border-cyan/40" />
      <span className="absolute bottom-4 right-4 h-6 w-6 border-b border-r border-cyan/40" />
      <div className="pb-scan pointer-events-none absolute inset-0" />
      <BootBackdrop reduced={reduced} />

      <div className="mx-auto flex w-full max-w-2xl flex-1 flex-col justify-center px-6">
        {!reduced && (
          <div className="space-y-1.5 text-[12px] leading-relaxed sm:text-[13px]">
            {doneLines.map((text, i) => (
              <div key={i} className={toneClass(LINES[i].tone)}>
                <span className="text-cyan/50">{"> "}</span>
                {text}
              </div>
            ))}
            {current && (
              <div className={toneClass(LINES[doneLines.length]?.tone)}>
                <span className="text-cyan/50">{"> "}</span>
                {current}
                <span className="animate-blink text-cyan">▊</span>
              </div>
            )}
          </div>
        )}

        {ready && (
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4 }}
            className="mt-10 flex flex-col items-center gap-4"
          >
            <button
              ref={enterRef}
              onClick={(e) => {
                e.stopPropagation();
                finish();
              }}
              onMouseEnter={() => audio.play("blip", 0.5)}
              className="border border-amber/60 bg-amber/10 px-10 py-4 text-sm tracking-[0.4em] text-amber transition-all hover:bg-amber/20 hover:shadow-[0_0_44px_rgb(var(--pb-amber) /0.4)]"
            >
              ▸ ENTER THE GRID
            </button>
            <span className="text-[10px] tracking-[0.3em] text-white/55">
              SOUND ONLINE · ESC TO SKIP
            </span>
          </motion.div>
        )}
      </div>

      {/* an always-present, keyboard-reachable way out of the cold boot */}
      <button
        ref={skipRef}
        onClick={(e) => {
          e.stopPropagation();
          finish();
        }}
        className="absolute right-5 top-5 border border-cyan/30 px-3 py-1.5 font-mono text-[10px] tracking-[0.3em] text-cyan/80 transition-colors hover:bg-cyan/10"
      >
        SKIP BOOT »
      </button>

      {/* progress rail */}
      <div className="mx-auto mb-8 w-full max-w-2xl px-6">
        <div className="flex items-center justify-between pb-2 text-[10px] tracking-[0.3em] text-white/55">
          <span>BOOTING…</span>
          <span>{Math.round(progress * 100)}%</span>
        </div>
        <div className="h-px bg-white/10">
          <div
            className="h-px bg-cyan transition-[width] duration-200"
            style={{ width: `${progress * 100}%`, boxShadow: "0 0 12px #3ef0ff" }}
          />
        </div>
      </div>
    </motion.div>
  );
}
