import { useCallback, useEffect } from "react";
import { motion } from "framer-motion";
import { audio } from "@/audio/miniAudio";
import { osStore, useOS, type AppId, type WinState } from "./osStore";

/**
 * A PROTOBEAR OS window — manual pointer-drag on the title bar (positions
 * live in the store), focus-on-touch, minimize/maximize/close chrome.
 * Body content is the app's own section component, trimmed to window scale.
 */

export function OSWindow({
  win,
  title,
  glyph,
  children,
}: {
  win: WinState;
  title: string;
  glyph: string;
  children: React.ReactNode;
}) {
  const { focused } = useOS();
  const active = focused === win.id;

  const onTitlePointerDown = useCallback(
    (e: React.PointerEvent) => {
      if ((e.target as HTMLElement).closest("button")) return;
      osStore.focus(win.id);
      if (win.max) return;
      const startX = e.clientX - win.x;
      const startY = e.clientY - win.y;
      const move = (ev: PointerEvent) => {
        const vw = window.innerWidth;
        const vh = window.innerHeight;
        osStore.setPos(
          win.id,
          Math.max(8 - win.w, Math.min(ev.clientX - startX, vw - 80)),
          Math.max(0, Math.min(ev.clientY - startY, vh - 60)),
        );
      };
      const up = () => {
        window.removeEventListener("pointermove", move);
      };
      window.addEventListener("pointermove", move);
      window.addEventListener("pointerup", up, { once: true });
    },
    [win.id, win.x, win.y, win.max, win.w],
  );

  // window manners: a soft open blip + settle, a low tick on close
  useEffect(() => {
    audio.play("blip", 0.5);
    return () => audio.play("tick", 0.6);
  }, []);

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.965 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.97 }}
      transition={{ duration: 0.18, ease: "easeOut" }}
      role="dialog"
      aria-label={title}
      onPointerDown={() => osStore.focus(win.id)}
      className={`fixed flex flex-col overflow-hidden rounded-lg border bg-void/92 shadow-[0_30px_80px_-20px_rgb(0_0_0/0.9)] backdrop-blur-md transition-shadow ${
        win.max
          ? "inset-2 md:inset-4"
          : "border-white/15"
      } ${active ? "border-cyan/40 shadow-[0_0_0_1px_rgb(var(--pb-cyan)/0.25),0_30px_80px_-20px_rgb(0_0_0/0.9)]" : ""} ${
        win.min ? "hidden" : ""
      }`}
      style={win.max ? { zIndex: win.z } : { left: win.x, top: win.y, width: win.w, height: win.h, zIndex: win.z, maxWidth: "94vw", maxHeight: "82vh" }}
    >
      {/* title bar */}
      <div
        onPointerDown={onTitlePointerDown}
        onDoubleClick={() => osStore.toggleMax(win.id)}
        className={`flex shrink-0 cursor-grab items-center justify-between gap-2 border-b px-3 py-2 font-mono text-[10px] tracking-[0.25em] active:cursor-grabbing ${
          active ? "border-cyan/30 bg-charcoal/90 text-cyan" : "border-white/10 bg-charcoal/70 text-white/60"
        }`}
      >
        <span className="flex min-w-0 items-center gap-2">
          <span aria-hidden>{glyph}</span>
          <span className="truncate">{title}</span>
        </span>
        <span className="flex shrink-0 items-center gap-1">
          <button
            aria-label={`Minimize ${title}`}
            onClick={() => {
              audio.play("tick");
              osStore.toggleMin(win.id);
            }}
            className="grid h-6 w-6 place-items-center rounded-sm border border-white/15 text-white/65 hover:border-amber/60 hover:text-amber"
          >
            —
          </button>
          <button
            aria-label={`Maximize ${title}`}
            onClick={() => {
              audio.play("tick");
              osStore.toggleMax(win.id);
            }}
            className="grid h-6 w-6 place-items-center rounded-sm border border-white/15 text-white/65 hover:border-cyan/60 hover:text-cyan"
          >
            ▢
          </button>
          <button
            aria-label={`Close ${title}`}
            onClick={() => {
              audio.play("toggle");
              osStore.close(win.id);
            }}
            className="grid h-6 w-6 place-items-center rounded-sm border border-white/15 text-white/65 hover:border-[#ff5b5b]/60 hover:text-[#ff5b5b]"
          >
            ✕
          </button>
        </span>
      </div>

      {/* app body — the section component, rescaled to window size */}
      <div className="os-app min-h-0 flex-1 overflow-y-auto overflow-x-hidden">
        {children}
      </div>
    </motion.div>
  );
}

/** Escape minimizes the focused window (recoverable from the taskbar) —
 *  closing outright on a stray Escape is too punishing. */
export function useOSWindowHotkeys() {
  const { focused } = useOS();
  return useCallback(
    (e: KeyboardEvent) => {
      if (e.key === "Escape" && focused) {
        // don't hijack Escape from the fullscreen game overlay (it manages itself)
        if (document.body.dataset.arcadeOpen) return;
        const el = document.activeElement;
        if (el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement) return;
        osStore.toggleMin(focused);
      }
    },
    [focused],
  );
}

export type { AppId };
