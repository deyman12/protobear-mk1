import { useState } from "react";
import { audio, type VolBus } from "@/audio/miniAudio";
import { lifePrefs, useTrackingPref } from "@/state/lifePrefs";

/**
 * OS Settings — brief §7.5's volume architecture as a real app: independent
 * master / SFX / music / ambience buses with live-applied, persisted levels.
 */

const BUSES: { id: VolBus; label: string; hint: string }[] = [
  { id: "master", label: "MASTER", hint: "everything" },
  { id: "sfx", label: "SFX", hint: "cues, weapons, impacts" },
  { id: "music", label: "MUSIC", hint: "per-sim stems" },
  { id: "ambient", label: "AMBIENCE", hint: "sector beds" },
];

export function SettingsApp() {
  // local mirror so the sliders re-render; values apply live to the buses
  const [vols, setVols] = useState<Record<VolBus, number>>(() => ({
    master: audio.getVolume("master"),
    sfx: audio.getVolume("sfx"),
    music: audio.getVolume("music"),
    ambient: audio.getVolume("ambient"),
  }));
  const [muted, setMuted] = useState(audio.muted);
  const [music, setMusic] = useState(audio.musicEnabled);
  const tracking = useTrackingPref();

  const set = (bus: VolBus, v: number) => {
    audio.init(); // a slider drag is a gesture — safe to unlock
    audio.setVolume(bus, v);
    setVols((prev) => ({ ...prev, [bus]: v }));
  };

  return (
    <div className="p-5 font-mono text-[11px] tracking-[0.15em]">
      <div className="text-[10px] tracking-[0.3em] text-white/35">AUDIO BUSES — APPLIED LIVE, PERSISTED ON THIS TERMINAL</div>

      <div className="mt-4 space-y-4">
        {BUSES.map((b) => (
          <div key={b.id}>
            <div className="flex items-center justify-between">
              <span className="text-cyan">{b.label}</span>
              <span className="text-white/40">{Math.round(vols[b.id] * 100)}%</span>
            </div>
            <input
              type="range"
              min={0}
              max={100}
              value={Math.round(vols[b.id] * 100)}
              aria-label={`${b.label} volume`}
              onChange={(e) => set(b.id, Number(e.target.value) / 100)}
              onInput={(e) => {
                // fill the track up to the thumb (brand HUD look)
                (e.target as HTMLInputElement).style.setProperty("--pb-fill", `${e.currentTarget.value}%`);
              }}
              ref={(el) => el?.style.setProperty("--pb-fill", `${Math.round(vols[b.id] * 100)}%`)}
              className="pb-slider mt-1.5 w-full"
            />
            <div className="text-[9px] tracking-[0.2em] text-white/25">{b.hint}</div>
          </div>
        ))}
      </div>

      <div className="mt-6 border-t border-white/10 pt-4">
        <div className="flex gap-2">
          <button
            onClick={() => {
              audio.init();
              setMuted(audio.toggleMuted());
              audio.play("toggle");
            }}
            className={`flex-1 rounded-sm border px-3 py-2 text-[10px] tracking-[0.25em] transition-colors ${
              muted ? "border-white/15 text-white/40" : "border-cyan/50 text-cyan"
            }`}
          >
            {muted ? "SOUND OFF" : "SOUND ON"}
          </button>
          <button
            onClick={() => {
              audio.init();
              audio.setMusicEnabled(!audio.musicEnabled);
              setMusic(audio.musicEnabled);
              audio.play("toggle");
            }}
            className={`flex-1 rounded-sm border px-3 py-2 text-[10px] tracking-[0.25em] transition-colors ${
              music ? "border-cyan/50 text-cyan" : "border-white/15 text-white/40"
            }`}
          >
            {music ? "STEMS ON" : "STEMS OFF"}
          </button>
        </div>
        <button
          onClick={() => {
            audio.play("toggle");
            lifePrefs.set(!lifePrefs.get());
          }}
          aria-pressed={tracking}
          className={`mt-2 w-full rounded-sm border px-3 py-2 text-[10px] tracking-[0.25em] transition-colors ${
            tracking ? "border-cyan/50 text-cyan" : "border-white/15 text-white/40"
          }`}
        >
          {tracking ? "HEAD TRACKING ON" : "HEAD TRACKING OFF"}
        </button>
        <p className="mt-3 text-[9px] leading-relaxed tracking-[0.1em] text-white/25">
          reduced-motion preference is honored system-wide (boot, cursor easing,
          mascot, idle animation, tracking pauses).
        </p>
      </div>
    </div>
  );
}
