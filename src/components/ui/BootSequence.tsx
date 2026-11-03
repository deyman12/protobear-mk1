import { useCallback, useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { audio } from "@/audio/miniAudio";
import { achievementStore } from "@/state/achievements";
import { useReducedMotion } from "@/hooks/useReducedMotion";

/**
 * PROTOBEAR OS boot sequence — the site's opening beat and the audio-unlock
 * moment (the ENTER gate is a user gesture, so the AudioContext can start).
 * Shown once per browser session; ESC or the skip link bypasses everything.
 * Reduced motion: a compact instant version — the gate still appears.
 */

const BOOT_KEY = "pbmk1:booted";

const LINES: { text: string; ok?: string; delay?: number; tone?: "cyan" | "amber" | "dim" }[] = [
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

export function BootSequence({ onComplete }: { onComplete: () => void }) {
  const reduced = useReducedMotion();
  // mounting is controlled by App (session flag); this component always boots
  const [lineCount, setLineCount] = useState(reduced ? LINES.length : 0);
  const [typed, setTyped] = useState(reduced ? 999 : 0);
  const [leaving, setLeaving] = useState(false);
  const timers = useRef<number[]>([]);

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
    window.setTimeout(() => {
      onComplete();
    }, 620);
  }, [onComplete]);

  // typewriter progression through the boot lines
  useEffect(() => {
    if (reduced) return;
    let cancelled = false;
    let line = 0;
    let char = 0;

    const step = () => {
      if (cancelled || line >= LINES.length) {
        if (!cancelled && line >= LINES.length) setLineCount(LINES.length);
        return;
      }
      const entry = LINES[line];
      char += 3;
      if (char >= entry.text.length) {
        setTyped(999);
        setLineCount(line + 1);
        line += 1;
        char = 0;
        if (line < LINES.length) {
          timers.current.push(window.setTimeout(step, LINES[line].delay ?? 240));
        }
      } else {
        setTyped(char);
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

  // ESC / any key skips once lines are running
  useEffect(() => {
    if (leaving) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" || e.key === "Enter") finish();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [leaving, finish]);


  const ready = lineCount >= LINES.length;
  const progress = Math.min(1, (lineCount + (typed >= 999 ? 0 : 0.5)) / LINES.length);

  return (

      <motion.div
        key="boot"
        aria-modal="true"
        role="dialog"
        aria-label="PROTOBEAR OS boot sequence"
        initial={{ opacity: 1 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0, transition: { duration: 0.6 } }}
        className={`fixed inset-0 z-[80] flex flex-col bg-void font-mono ${leaving ? "pointer-events-none" : ""}`}
        onClick={() => ready && finish()}
      >
        {/* corner brackets */}
        <span className="absolute left-4 top-4 h-6 w-6 border-l border-t border-cyan/40" />
        <span className="absolute right-4 top-4 h-6 w-6 border-r border-t border-cyan/40" />
        <span className="absolute bottom-4 left-4 h-6 w-6 border-b border-l border-cyan/40" />
        <span className="absolute bottom-4 right-4 h-6 w-6 border-b border-r border-cyan/40" />
        <div className="pb-scan pointer-events-none absolute inset-0" />

        <div className="mx-auto flex w-full max-w-2xl flex-1 flex-col justify-center px-6">
          {!reduced && (
            <div className="space-y-1.5 text-[12px] leading-relaxed sm:text-[13px]">
              {LINES.slice(0, lineCount).map((entry, i) => {
                const done = i < lineCount - 1 || typed >= 999;
                const color =
                  entry.tone === "amber"
                    ? "text-amber"
                    : entry.tone === "cyan"
                      ? "text-cyan"
                      : entry.tone === "dim"
                        ? "text-white/30"
                        : "text-white/55";
                return (
                  <div key={i} className={color}>
                    <span className="text-cyan/50">{"> "}</span>
                    {done ? entry.text : entry.text.slice(0, typed)}
                    {!done && <span className="animate-blink text-cyan">▊</span>}
                  </div>
                );
              })}
              {!ready && <span className="inline-block h-4 w-2 animate-blink bg-cyan/70" />}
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
                onClick={(e) => {
                  e.stopPropagation();
                  finish();
                }}
                onMouseEnter={() => audio.play("blip", 0.5)}
                className="border border-amber/60 bg-amber/10 px-10 py-4 text-sm tracking-[0.4em] text-amber transition-all hover:bg-amber/20 hover:shadow-[0_0_44px_rgba(255,179,71,0.4)]"
              >
                ▸ ENTER THE GRID
              </button>
              <span className="text-[10px] tracking-[0.3em] text-white/30">
                SOUND ONLINE · ESC TO SKIP
              </span>
            </motion.div>
          )}
        </div>

        {/* progress rail */}
        <div className="mx-auto mb-8 w-full max-w-2xl px-6">
          <div className="flex items-center justify-between pb-2 text-[10px] tracking-[0.3em] text-white/30">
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
