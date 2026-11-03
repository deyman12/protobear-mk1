import { useRef } from "react";
import { motion, useInView } from "framer-motion";
import { audio } from "@/audio/miniAudio";
import { achievementStore } from "@/state/achievements";
import { CHARACTERS } from "@/content/characters";
import { ENVIRONMENTS } from "@/content/environments";
import { showcaseStore, useShowcaseSelection } from "@/state/showcase";
import { DecodeText } from "@/components/ui/DecodeText";
import { ShowcaseCanvas } from "@/components/canvas/ShowcaseCanvas";
import { useScreenStress, CrackLayer } from "@/components/ui/CrackOverlay";

/**
 * // 05 — SENTINEL ARCHIVE
 *
 * Character showcase: switch between guardian variants, rotate 360°, inspect
 * the loadout, and theme the scene. The environment choice also re-colors the
 * fixed backdrop scene page-wide (see EnvironmentRig).
 */

const WEAPON_LABEL: Record<string, string> = {
  "ak-cyber": "AK-CYBER ENERGY RIFLE",
  "energy-katana": "ENERGY KATANA",
  "dual-blades": "DUAL ENERGY BLADES",
  "titan-hammer": "TITAN HAMMER",
};

export function SentinelArchive() {
  const root = useRef<HTMLDivElement>(null);
  // SCREEN STRESS easter egg: hammer the viewport and the glass cracks
  const crack = useScreenStress(true);
  // mount the second WebGL context only when the section is near the viewport
  const near = useInView(root, { margin: "400px", once: false });
  const { characterId, environmentId } = useShowcaseSelection();
  const character = CHARACTERS.find((c) => c.id === characterId)!;
  const environment = ENVIRONMENTS.find((e) => e.id === environmentId)!;

  return (
    <section id="archive" className="relative px-5 py-28">
      <div className="mx-auto max-w-7xl">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-80px" }}
          transition={{ duration: 0.6 }}
        >
          <p className="font-mono text-xs tracking-[0.4em] text-cyan">// 05 — SENTINEL ARCHIVE</p>
          <h2 className="mt-3 font-display text-4xl font-bold sm:text-5xl">
            <DecodeText text="Choose your sentinel." delay={0.15} />
          </h2>
          <p className="mt-4 max-w-xl text-white/50">
            Four guardian builds, four sector themes. Your environment choice re-themes the
            entire Grid behind this page; drag the dais to inspect a sentinel from every angle.
          </p>
        </motion.div>

        <div ref={root} className="mt-14 grid gap-8 lg:grid-cols-[1.05fr_1fr]">
          {/* viewport */}
          <motion.div
            data-bear-card
            initial={{ opacity: 0, scale: 0.98 }}
            whileInView={{ opacity: 1, scale: 1 }}
            viewport={{ once: true, margin: "-100px" }}
            transition={{ duration: 0.6 }}
            onClick={crack.register}
            className="relative aspect-[4/3.4] cursor-stress overflow-hidden rounded-lg border border-cyan/20 bg-void"
          >
            <span className="absolute left-3 top-3 z-10 h-4 w-4 border-l border-t border-cyan/50" />
            <span className="absolute right-3 top-3 z-10 h-4 w-4 border-r border-t border-cyan/50" />
            <span className="absolute bottom-3 left-3 z-10 h-4 w-4 border-b border-l border-cyan/50" />
            <span className="absolute bottom-3 right-3 z-10 h-4 w-4 border-b border-r border-cyan/50" />

            {near ? (
              <ShowcaseCanvas />
            ) : (
              <div className="grid h-full place-items-center font-mono text-[10px] tracking-[0.3em] text-white/25">
                ARCHIVE FEED STANDBY…
              </div>
            )}

            <div className="pointer-events-none absolute bottom-3 left-1/2 -translate-x-1/2 font-mono text-[9px] tracking-[0.3em] text-white/35">
              DRAG TO ROTATE · 360°
            </div>
            <CrackLayer stage={crack.stage} paths={crack.paths} healing={crack.healing} />
          </motion.div>

          {/* controls */}
          <div className="flex flex-col gap-6">
            <div>
              <div className="font-mono text-[10px] tracking-[0.35em] text-white/40">GUARDIAN VARIANT</div>
              <div className="mt-3 grid gap-2 sm:grid-cols-2">
                {CHARACTERS.map((c) => (
                  <button
                    key={c.id}
                    data-bear-card
                    onClick={() => {
                      audio.play("click");
                      achievementStore.unlock("sentinel-scholar");
                      showcaseStore.setCharacter(c.id);
                    }}
                    onMouseEnter={() => audio.play("blip", 0.4)}
                    className={`rounded-md border px-4 py-3 text-left transition-all ${
                      c.id === characterId
                        ? "border-cyan/60 bg-cyan/10 shadow-[0_0_24px_rgb(var(--pb-cyan) /0.15)]"
                        : "border-white/10 bg-charcoal/50 hover:border-cyan/35"
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      <span
                        className="h-2.5 w-2.5 rounded-full"
                        style={{ background: c.emissive, boxShadow: `0 0 10px ${c.emissive}` }}
                      />
                      <span className="font-display text-sm font-bold text-white/90">{c.name}</span>
                    </div>
                    <div className="mt-1 font-mono text-[9px] tracking-[0.25em] text-white/35">
                      {c.designation} · {WEAPON_LABEL[c.weapon]}
                    </div>
                  </button>
                ))}
              </div>
            </div>

            <div>
              <div className="font-mono text-[10px] tracking-[0.35em] text-white/40">SECTOR THEME</div>
              <div className="mt-3 flex flex-wrap gap-2">
                {ENVIRONMENTS.map((e) => (
                  <button
                    key={e.id}
                    onClick={() => {
                      audio.play("toggle");
                      achievementStore.unlock("world-walker");
                      showcaseStore.setEnvironment(e.id);
                    }}
                    onMouseEnter={() => audio.play("blip", 0.35)}
                    className={`flex items-center gap-2 rounded-sm border px-3 py-2 font-mono text-[10px] tracking-[0.2em] transition-all ${
                      e.id === environmentId
                        ? "border-cyan/60 bg-cyan/10 text-cyan"
                        : "border-white/10 bg-charcoal/50 text-white/50 hover:border-cyan/35"
                    }`}
                  >
                    <span
                      className="h-2 w-2 rounded-full"
                      style={{ background: e.ground.ring, boxShadow: `0 0 8px ${e.ground.ring}` }}
                    />
                    {e.name}
                  </button>
                ))}
              </div>
            </div>

            {/* dossier */}
            <motion.div
              drag
              dragSnapToOrigin
              dragElastic={0.24}
              whileDrag={{ rotate: -1.4, scale: 1.02, zIndex: 30 }}
              className="relative flex-1 cursor-grab rounded-lg border border-cyan/15 bg-charcoal/60 p-6 shadow-[0_18px_40px_-24px_rgb(0_0_0/0.8)] backdrop-blur-sm active:cursor-grabbing"
            >
              <div className="pointer-events-none absolute inset-x-0 top-0 h-20 animate-sweep bg-gradient-to-b from-cyan/10 to-transparent" />
              <div className="flex items-center justify-between font-mono text-[10px] tracking-[0.3em]">
                <span className="text-amber">DOSSIER — {character.designation}</span>
                <span className="text-cyan/60">{WEAPON_LABEL[character.weapon]}</span>
              </div>
              <h3 className="mt-3 font-display text-2xl font-bold">{character.name}</h3>
              <p className="mt-3 text-sm leading-relaxed text-white/55">{character.description}</p>
              <p className="mt-4 font-mono text-[10px] tracking-[0.2em] text-white/35">
                HOME SECTOR:{" "}
                <button
                  onClick={() => {
                    audio.play("click");
                    showcaseStore.setEnvironment(character.envId);
                  }}
                  className="text-cyan/80 underline decoration-cyan/30 underline-offset-4 hover:text-cyan"
                >
                  {ENVIRONMENTS.find((e) => e.id === character.envId)!.name}
                </button>{" "}
                — ACTIVE THEME: <span className="text-white/60">{environment.name}</span>
              </p>
            </motion.div>
          </div>
        </div>
      </div>
    </section>
  );
}
