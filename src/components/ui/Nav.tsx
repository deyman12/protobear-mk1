import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { audio } from "@/audio/miniAudio";
import { USERNAME } from "@/lib/constants";

const LINKS = [
  { href: "#mission", label: "MISSION" },
  { href: "#intel", label: "INTEL" },
  { href: "#profile", label: "PROFILE" },
  { href: "#arcade", label: "ARCADE" },
  { href: "#archive", label: "ARCHIVE" },
  { href: "#manual", label: "MANUAL" },
];

export function Nav({ onEnterOS }: { onEnterOS?: () => void }) {
  const [solid, setSolid] = useState(false);
  const [open, setOpen] = useState(false);
  const [muted, setMuted] = useState(audio.muted);
  const [music, setMusic] = useState(audio.musicEnabled);

  useEffect(() => {
    const onScroll = () => setSolid(window.scrollY > 40);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <motion.nav
      initial={{ y: -40, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.7, ease: "easeOut" }}
      className={`fixed inset-x-0 top-0 z-50 transition-colors ${
        solid ? "bg-void/80 backdrop-blur border-b border-cyan/20" : "bg-transparent"
      }`}
    >
      <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-4">
        <a href="#top" className="flex items-center gap-3">
          <span className="grid h-9 w-9 place-items-center rounded-md border border-cyan/40 bg-charcoal text-cyan text-glow">
            🐻
          </span>
          <span className="font-mono text-sm tracking-[0.3em] text-cyan">PROTOBEAR</span>
          <span className="hidden font-mono text-xs text-white/55 sm:inline">v{USERNAME.slice(-2)}</span>
        </a>

        <div className="hidden items-center gap-8 md:flex">
          {LINKS.map((l) => (
            <a
              key={l.href}
              href={l.href}
              className="group relative font-mono text-xs tracking-[0.25em] text-white/60 transition-colors hover:text-cyan"
            >
              {l.label}
              <span className="absolute -bottom-1 left-0 h-px w-0 bg-cyan transition-all duration-300 group-hover:w-full" />
            </a>
          ))}
          <button
            aria-label={muted ? "Enable sound" : "Mute sound"}
            aria-pressed={!muted}
            onClick={() => {
              audio.init();
              const m = audio.toggleMuted();
              setMuted(m);
              if (!m) audio.play("toggle");
            }}
            onMouseEnter={() => audio.play("blip", 0.5)}
            className="font-mono text-[10px] tracking-[0.2em] text-white/55 transition-colors hover:text-cyan"
          >
            {muted ? "[SND OFF]" : "[SND ON]"}
          </button>
          <button
            aria-label={music ? "Disable game music" : "Enable game music"}
            aria-pressed={music}
            onClick={() => {
              audio.init();
              const v = !audio.musicEnabled;
              audio.setMusicEnabled(v);
              setMusic(v);
              audio.play("toggle");
            }}
            onMouseEnter={() => audio.play("blip", 0.5)}
            className="font-mono text-[10px] tracking-[0.2em] text-white/55 transition-colors hover:text-cyan"
          >
            {music ? "[MUS ON]" : "[MUS OFF]"}
          </button>
          {onEnterOS && (
            <button
              onClick={() => {
                audio.play("deploy", 0.8);
                onEnterOS();
              }}
              onMouseEnter={() => audio.play("blip", 0.5)}
              className="font-mono text-[10px] tracking-[0.2em] text-white/55 transition-colors hover:text-cyan"
              title="PROTOBEAR OS desktop"
            >
              [ OS ]
            </button>
          )}
          <a
            href="#enter"
            className="rounded-sm border border-amber/50 px-4 py-2 font-mono text-xs tracking-[0.2em] text-amber transition-all hover:bg-amber/10 hover:shadow-[0_0_20px_rgb(var(--pb-amber) /0.35)]"
          >
            DEPLOY
          </a>
        </div>

        <button
          aria-label="Toggle menu"
          aria-expanded={open}
          onClick={() => setOpen((v) => !v)}
          className="grid h-9 w-9 place-items-center rounded-md border border-cyan/30 md:hidden"
        >
          <span className="relative block h-3 w-4">
            <span className={`absolute left-0 top-0 h-px w-full bg-cyan transition-transform ${open ? "translate-y-1.5 rotate-45" : ""}`} />
            <span className={`absolute left-0 bottom-0 h-px w-full bg-cyan transition-transform ${open ? "-translate-y-1.5 -rotate-45" : ""}`} />
          </span>
        </button>
      </div>

      {open && (
        <div className="border-t border-cyan/20 bg-void/95 px-5 py-4 md:hidden">
          {LINKS.map((l) => (
            <a
              key={l.href}
              href={l.href}
              onClick={() => setOpen(false)}
              className="block py-3 font-mono text-sm tracking-[0.2em] text-white/70 hover:text-cyan"
            >
              {l.label}
            </a>
          ))}
          {onEnterOS && (
            <button
              onClick={() => {
                audio.play("deploy", 0.8);
                onEnterOS();
              }}
              className="block py-3 font-mono text-sm tracking-[0.2em] text-cyan"
            >
              ▸ ENTER PROTOBEAR OS
            </button>
          )}
          <a href="#enter" onClick={() => setOpen(false)} className="block py-3 font-mono text-sm tracking-[0.2em] text-amber">
            DEPLOY
          </a>
          <button
            onClick={() => {
              audio.init();
              const m = audio.toggleMuted();
              setMuted(m);
              if (!m) audio.play("toggle");
            }}
            className="block py-3 font-mono text-sm tracking-[0.2em] text-white/65"
          >
            SOUND: {muted ? "OFF" : "ON"}
          </button>
          <button
            onClick={() => {
              audio.init();
              const v = !audio.musicEnabled;
              audio.setMusicEnabled(v);
              setMusic(v);
              audio.play("toggle");
            }}
            className="block py-3 font-mono text-sm tracking-[0.2em] text-white/65"
          >
            GAME MUSIC: {music ? "ON" : "OFF"}
          </button>
        </div>
      )}
    </motion.nav>
  );
}
