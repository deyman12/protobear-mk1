import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { audio } from "@/audio/miniAudio";
import { useOS, osStore, type AppId } from "./osStore";
import { APPS, appById } from "./apps";
import { OSWindow, useOSWindowHotkeys } from "./OSWindow";
import { ShellProvider } from "./shell";
import { useProgress } from "@/state/progress";
import { activeMission } from "@/content/missions";
import { dailyStore } from "@/state/daily";
import { showcaseStore } from "@/state/showcase";

/**
 * PROTOBEAR OS — the desktop shell (brief §4). The scroll page's sections
 * become draggable apps over the same living 3D backdrop. The classic scroll
 * page stays available as an escape hatch (taskbar toggle).
 */

function DesktopIcon({ appId, glyph, title, hint, i, badge }: { appId: AppId; glyph: string; title: string; hint: string; i: number; badge?: boolean }) {
  return (
    <motion.button
      initial={{ opacity: 0, y: -8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.15 + i * 0.06, duration: 0.4 }}
      onClick={() => {
        audio.play("click");
        // Opening any app is not "launching a sim" — SIM OPERATOR belongs to
        // the arcade's real LAUNCH action (found in the 2026-11-23 audit).
        osStore.open(appId);
      }}
      onMouseEnter={() => audio.play("blip", 0.4)}
      className="group relative flex w-[68px] shrink-0 flex-col items-center gap-1 rounded-md p-1.5 text-center transition-colors hover:bg-white/5 focus-visible:bg-white/5"
      title={hint}
    >
      <span className="grid h-10 w-10 place-items-center rounded-md border border-cyan/30 bg-charcoal/80 font-mono text-base text-cyan text-glow transition-all group-hover:border-cyan/70 group-hover:shadow-[0_0_18px_rgb(var(--pb-cyan)/0.35)]">
        {glyph}
      </span>
      {badge && (
        <span className="absolute right-1.5 top-1.5 h-2 w-2 animate-blink rounded-full bg-amber shadow-[0_0_8px_rgb(var(--pb-amber))]" />
      )}
      <span className="font-mono text-[10px] leading-tight tracking-[0.18em] text-white/55 group-hover:text-white/85">
        {title}
      </span>
    </motion.button>
  );
}

function Taskbar({ onScrollMode }: { onScrollMode: () => void }) {
  const { wins, focused } = useOS();
  const [now, setNow] = useState(() => new Date());
  const [muted, setMuted] = useState(audio.muted);
  const [music, setMusic] = useState(audio.musicEnabled);
  const [view, setView] = useState(showcaseStore.getSnapshot().viewMode);

  useEffect(() => {
    const iv = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(iv);
  }, []);

  const cycleView = () => {
    const order = ["default", "warfront", "skyline"] as const;
    const next = order[(order.indexOf((view ?? "default") as "default") + 1) % order.length];
    showcaseStore.setView(next);
    setView(next);
    audio.play("whoosh", 0.8);
  };

  return (
    <div className="fixed inset-x-0 bottom-0 z-[60] flex items-center gap-2 border-t border-cyan/25 bg-void/90 px-3 py-1.5 font-mono text-[10px] tracking-[0.2em] backdrop-blur-md">
      <span className="flex shrink-0 items-center gap-2 pr-2 text-cyan">
        <span className="grid h-6 w-6 place-items-center rounded border border-cyan/40 bg-charcoal text-[11px]">🐻</span>
        <span className="hidden sm:inline">PROTOBEAR OS</span>
      </span>

      <div className="flex min-w-0 flex-1 items-center gap-1 overflow-x-auto">
        {wins.map((w) => {
          const app = appById(w.id);
          return (
            <button
              key={w.id}
              onClick={() => {
                audio.play("tick");
                if (w.min) osStore.toggleMin(w.id);
                else if (focused === w.id) osStore.toggleMin(w.id);
                else osStore.focus(w.id);
              }}
              className={`shrink-0 rounded-sm border px-2.5 py-1 transition-colors ${
                focused === w.id && !w.min
                  ? "border-cyan/50 bg-cyan/10 text-cyan"
                  : "border-white/10 text-white/60 hover:border-cyan/35 hover:text-white/75"
              } ${w.min ? "opacity-70" : ""}`}
            >
              {app.glyph} {app.title}
            </button>
          );
        })}
      </div>

      <button
        aria-label={muted ? "Enable sound" : "Mute sound"}
        onClick={() => {
          audio.init();
          setMuted(audio.toggleMuted());
          if (!audio.muted) audio.play("toggle");
        }}
        className="shrink-0 text-white/55 transition-colors hover:text-cyan"
      >
        {muted ? "[SND OFF]" : "[SND ON]"}
      </button>
      <button
        aria-label={music ? "Disable game music" : "Enable game music"}
        onClick={() => {
          audio.init();
          audio.setMusicEnabled(!audio.musicEnabled);
          setMusic(audio.musicEnabled);
          audio.play("toggle");
        }}
        className="hidden shrink-0 text-white/55 transition-colors hover:text-cyan sm:inline"
      >
        {music ? "[MUS ON]" : "[MUS OFF]"}
      </button>
      <button
        onClick={cycleView}
        className="hidden shrink-0 rounded-sm border border-cyan/30 px-2 py-1 text-cyan/80 transition-colors hover:bg-cyan/10 sm:inline"
        title="Cycle backdrop view (warfront tanks & jet flyby / citadel skyline)"
      >
        ◈ VIEW: {(view ?? "default").toUpperCase()}
      </button>
      <button
        onClick={() => {
          audio.play("toggle");
          onScrollMode();
        }}
        className="shrink-0 rounded-sm border border-amber/40 px-2 py-1 text-amber/90 transition-colors hover:bg-amber/10"
        title="Classic scroll page"
      >
        ⇄ SCROLL
      </button>
      <span className="hidden shrink-0 text-white/55 md:inline">
        {now.toISOString().slice(11, 19)} UTC
      </span>
    </div>
  );
}

/** Desktop widget — the hero's identity, compacted for OS mode.
 *  Desktop-pointers only: on phones the launcher IS the identity, and the
 *  widget would collide with the centered bear. */
function HeroWidget() {
  return (
    <motion.div
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.35, duration: 0.6 }}
      className="pointer-events-none fixed left-1/2 top-[13vh] z-[35] hidden -translate-x-1/2 text-center md:block"
    >
      <p className="font-mono text-[10px] tracking-[0.35em] text-cyan/80">[ OPERATIVE // @protobearmk1 ]</p>
      <h1 className="mt-2 font-display text-4xl font-bold leading-none sm:text-5xl">
        DEFENDING THE
        <br />
        DIGITAL FRONTIER.
      </h1>
      <p className="mt-3 font-mono text-[11px] tracking-[0.3em] text-white/55">SMALL BEAR. MASSIVE FIREWALL.</p>
      <button
        onClick={() => {
          audio.play("deploy", 0.8);
          osStore.open("arcade");
        }}
        onMouseEnter={() => audio.play("blip", 0.5)}
        className="pointer-events-auto mt-5 rounded-sm border border-cyan/50 px-5 py-2.5 font-mono text-[11px] tracking-[0.3em] text-cyan transition-all hover:bg-cyan/10 hover:shadow-[0_0_28px_rgb(var(--pb-cyan)/0.35)]"
      >
        ▸ LAUNCH TRAINING SIMS
      </button>
    </motion.div>
  );
}

export function OSDesktop({ onScrollMode }: { onScrollMode: () => void }) {
  const { wins } = useOS();
  const hotkeys = useOSWindowHotkeys();
  const progress = useProgress();

  // icon badges — amber dot = there is something to do in that app
  const badges: Partial<Record<AppId, boolean>> = {
    mission: !dailyStore.isDone(),
    arcade: !!activeMission(progress.missions),
  };

  useEffect(() => {
    window.addEventListener("keydown", hotkeys);
    return () => window.removeEventListener("keydown", hotkeys);
  }, [hotkeys]);

  // the desktop lands with the command deck open — never an empty screen
  useEffect(() => {
    const t = setTimeout(() => osStore.open("mission"), 350);
    return () => clearTimeout(t);
  }, []);

  return (
    <div className="fixed inset-0 z-10 overflow-hidden">
      {/* desktop icons */}
      {/* desktop icons — below the window layer, scrollable when the app
          count outgrows the viewport height */}
      <div className="absolute bottom-14 left-2 top-2 z-[5] flex flex-col overflow-y-auto overflow-x-hidden py-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        <div className="flex flex-col gap-0.5">
          {APPS.map((a, i) => (
            <DesktopIcon key={a.id} appId={a.id} glyph={a.glyph} title={a.title} hint={a.hint} i={i} badge={badges[a.id]} />
          ))}
        </div>
      </div>

      {/* identity widget only on the clean desktop — it must never collide
          with open windows */}
      {wins.length === 0 && <HeroWidget />}

      {/* windows layer */}
      <AnimatePresence>
        {wins.map((w) => {
          const app = appById(w.id);
          return (
            <OSWindow key={w.id} win={w} title={app.title} glyph={app.glyph}>
              <ShellProvider value={{ embedded: true }}>{app.render()}</ShellProvider>
            </OSWindow>
          );
        })}
      </AnimatePresence>

      <Taskbar onScrollMode={onScrollMode} />
    </div>
  );
}
