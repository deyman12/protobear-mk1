import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { audio } from "@/audio/miniAudio";
import { GAMES, type GameId } from "@/content/games";
import {
  startCanvasGame,
  type GameFactory,
  type GameHud,
} from "@/games/engine";
import { createPacketStorm } from "@/games/packet-storm";
import { createGridRunner } from "@/games/grid-runner";
import { createPurgeProtocol } from "@/games/purge-protocol";
import { createVoidSweeper } from "@/games/void-sweeper";
import { createFirewallRouting } from "@/games/firewall-routing";

const FACTORIES: Record<GameId, GameFactory> = {
  "packet-storm": createPacketStorm,
  "grid-runner": createGridRunner,
  "purge-protocol": createPurgeProtocol,
  "void-sweeper": createVoidSweeper,
  "firewall-routing": createFirewallRouting,
};

const INITIAL_HUD: GameHud = { score: 0, best: 0, status: "", over: false, record: false };

export function GameOverlay({
  gameId,
  onClose,
}: {
  gameId: GameId;
  /** called with the run's final score + metrics when the overlay closes (null if aborted pre-start) */
  onClose: (result: { score: number; metrics: Record<string, number> } | null) => void;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const hudRef = useRef<GameHud>(INITIAL_HUD);
  const [hud, setHud] = useState<GameHud>(INITIAL_HUD);
  const meta = GAMES.find((g) => g.id === gameId)!;

  // games push every frame; only re-render the HUD when something actually changed
  const handleHud = useCallback((h: Partial<GameHud>) => {
    const next = { ...hudRef.current, ...h };
    const p = hudRef.current;
    if (h.metrics) hudMetricsRef.current = { ...hudMetricsRef.current, ...h.metrics };
    if (
      p.score !== next.score || p.best !== next.best || p.status !== next.status ||
      p.over !== next.over || p.record !== next.record || p.hp !== next.hp
    ) {
      hudRef.current = next;
      setHud(next);
    }
  }, []);
  const hudMetricsRef = useRef<Record<string, number>>({});

  const handleClose = useCallback(() => {
    const hadRun = hudRef.current.score > 0 || Object.keys(hudMetricsRef.current).length > 0;
    if (hadRun) {
      // new record gets its own fanfare instead of the generic exit blip
      if (hudRef.current.record && !hudRef.current.over) audio.play("victory", 0.9);
      onClose({
        score: hudRef.current.score,
        metrics: { ...hudMetricsRef.current },
      });
    } else {
      onClose(null);
    }
  }, [onClose]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const stop = startCanvasGame(canvas, FACTORIES[gameId], handleHud);
    // per-sim music stem — the arcade isn't a silent row of cabinets
    audio.startMusic(gameId);
    document.body.dataset.arcadeOpen = "1";
    document.body.style.overflow = "hidden";
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") handleClose();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      stop();
      audio.stopMusic();
      delete document.body.dataset.arcadeOpen;
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKey);
    };
  }, [gameId, handleHud, handleClose]);

  // portal to <body>: <main> creates a stacking context (z-10) that would let
  // the nav/hud (z-30/50) paint above a fullscreen game otherwise
  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`${meta.title} — training sim`}
      className="fixed inset-0 z-[70] flex flex-col bg-void/[0.985]"
    >
      <header className="flex items-center justify-between gap-4 border-b border-cyan/20 px-4 py-3 font-mono text-xs">
        <div className="flex min-w-0 items-center gap-3">
          <span className="truncate tracking-[0.25em] text-cyan text-glow">▸ {meta.title}</span>
          <span className="hidden truncate text-white/40 sm:inline">{hud.status}</span>
        </div>
        <div className="flex shrink-0 items-center gap-4">
          {hud.record && <span className="hidden text-amber sm:inline">◆ NEW RECORD</span>}
          <span className="text-white/70">
            SCORE <span className="text-cyan">{hud.score.toLocaleString("en-US")}</span>
          </span>
          <span className="hidden text-white/40 sm:inline">
            BEST <span className="text-white/70">{Math.max(hud.best, hud.score).toLocaleString("en-US")}</span>
          </span>
          <button
            ref={closeRef}
            onClick={() => {
              audio.play("toggle");
              handleClose();
            }}
            className="rounded-sm border border-white/20 px-3 py-1.5 tracking-[0.2em] text-white/60 transition-colors hover:border-cyan/60 hover:text-cyan"
          >
            EXIT ✕
          </button>
        </div>
      </header>

      {hud.hp !== undefined && (
        <div className="h-1 bg-white/5">
          <div
            className="h-full transition-[width] duration-200"
            style={{
              width: `${Math.round(hud.hp * 100)}%`,
              background: hud.hp > 0.35 ? "rgb(var(--pb-cyan))" : "#ff5b5b",
              boxShadow: `0 0 12px ${hud.hp > 0.35 ? "rgb(var(--pb-cyan))" : "#ff5b5b"}`,
            }}
          />
        </div>
      )}

      <div className="relative min-h-0 flex-1">
        <canvas ref={canvasRef} className="absolute inset-0 h-full w-full touch-none" />
        <div className="pb-scan pointer-events-none absolute inset-0" />

        {/* mobile keyboard host for the typing sim */}
        {gameId === "purge-protocol" && (
          <input
            aria-label="Type payloads here"
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            onChange={(e) => {
              if (e.target.value) {
                window.dispatchEvent(new CustomEvent("pbmk1:type", { detail: e.target.value.toLowerCase() }));
                e.target.value = "";
              }
            }}
            className="absolute inset-x-6 bottom-4 rounded border border-cyan/30 bg-black/60 px-3 py-2 font-mono text-sm text-cyan outline-none placeholder:text-white/25 md:hidden"
            placeholder="type here…"
          />
        )}
      </div>

      <footer className="border-t border-white/5 px-4 py-2 text-center font-mono text-[10px] tracking-[0.25em] text-white/30">
        {meta.controls} · ESC TO EXIT
      </footer>
    </div>,
    document.body,
  );
}
