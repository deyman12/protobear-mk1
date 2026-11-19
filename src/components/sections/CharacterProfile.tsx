import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { audio } from "@/audio/miniAudio";
import { KIT, USERNAME } from "@/lib/constants";
import { DecodeText } from "@/components/ui/DecodeText";

/** Distinct line-schematic per kit item — the "holo inspection" visual. */
function Schematic({ id }: { id: string }) {
  const common = "h-44 w-44";
  if (id === "helm") {
    return (
      <svg viewBox="0 0 200 200" className={`${common} animate-flicker`} aria-hidden>
        <path d="M45 120a55 55 0 0 1 110 0v18H45z" fill="none" stroke="currentColor" strokeWidth="2" />
        <path d="M55 100a45 30 0 0 1 90 0" fill="none" stroke="currentColor" strokeOpacity="0.5" strokeDasharray="4 4" />
        <rect x="62" y="104" width="76" height="14" fill="currentColor" opacity="0.35" />
        <motion.line
          x1="100" y1="42" x2="100" y2="150"
          style={{ stroke: "var(--pb-amber)", transformOrigin: "100px 100px" }}
          strokeOpacity="0.7"
          animate={{ rotate: 360 }} transition={{ duration: 5, repeat: Infinity, ease: "linear" }}
        />
        <circle cx="100" cy="100" r="72" fill="none" stroke="currentColor" strokeOpacity="0.2" strokeDasharray="3 6" />
      </svg>
    );
  }
  if (id === "plate") {
    return (
      <svg viewBox="0 0 200 200" className={`${common} animate-flicker`} aria-hidden>
        <path d="M100 30 160 62v56l-60 44-60-44V62z" fill="none" stroke="currentColor" strokeWidth="2" />
        <path d="M100 62l32 18v30l-32 24-32-24V80z" fill="none" stroke="currentColor" strokeOpacity="0.45" />
        <motion.rect
          x="88" width="24" height="10" style={{ fill: "var(--pb-amber)" }} opacity="0.8"
          animate={{ y: [46, 148, 46] }} transition={{ duration: 3.2, repeat: Infinity, ease: "easeInOut" }}
        />
      </svg>
    );
  }
  if (id === "belt") {
    return (
      <svg viewBox="0 0 200 200" className={`${common} animate-flicker`} aria-hidden>
        <rect x="26" y="86" width="148" height="26" fill="none" stroke="currentColor" strokeWidth="2" />
        {[0, 1, 2, 3, 4].map((i) => (
          <motion.rect
            key={i} x={34 + i * 28} y="94" width="14" height="10"
            fill="currentColor" opacity="0.4"
            animate={{ opacity: [0.15, 0.75, 0.15] }}
            transition={{ duration: 1.6, repeat: Infinity, delay: i * 0.22 }}
          />
        ))}
        <circle cx="100" cy="99" r="34" fill="none" style={{ stroke: "var(--pb-amber)" }} strokeOpacity="0.6" strokeDasharray="5 5" />
      </svg>
    );
  }
  if (id === "boots") {
    return (
      <svg viewBox="0 0 200 200" className={`${common} animate-flicker`} aria-hidden>
        <path d="M70 40v70l-14 22h64l-10-24V40z" fill="none" stroke="currentColor" strokeWidth="2" />
        <path d="M116 40v70l-12 22h62l-10-24V40z" fill="none" stroke="currentColor" strokeOpacity="0.55" strokeWidth="2" />
        {[0, 1, 2].map((i) => (
          <motion.rect
            key={i} x="52" y={136 + i * 10} width="116" height="4" fill="currentColor"
            animate={{ opacity: [0.1, 0.8, 0.1] }}
            transition={{ duration: 1.4, repeat: Infinity, delay: i * 0.3 }}
          />
        ))}
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 200 200" className={`${common} animate-flicker`} aria-hidden>
      <path d="M30 96h96l8-10h30v12h-22l-6 10h-14l-4 12h-16l-2-12H64l-8 16H40l6-16H30z" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
      <motion.rect
        x="120" y="70" width="8" height="44" style={{ fill: "var(--pb-amber)" }} opacity="0.7"
        animate={{ y: [70, 78, 70] }} transition={{ duration: 2.2, repeat: Infinity, ease: "easeInOut" }}
      />
      <circle cx="34" cy="96" r="18" fill="none" stroke="currentColor" strokeOpacity="0.4" strokeDasharray="3 5" />
    </svg>
  );
}

export function CharacterProfile() {
  const [sel, setSel] = useState(KIT[0].id);
  const item = KIT.find((k) => k.id === sel)!;

  return (
    <section id="profile" className="relative px-5 py-28">
      <div className="mx-auto max-w-7xl">
        <p className="font-mono text-xs tracking-[0.4em] text-cyan">// 03 — CHARACTER PROFILE</p>
        <h2 className="mt-3 font-display text-4xl font-bold sm:text-5xl">
          <DecodeText text="Operative" delay={0.15} />{" "}
          <span className="text-amber">@{USERNAME}</span>
        </h2>

        <div className="mt-14 grid gap-10 lg:grid-cols-2">
          <div>
            <p className="max-w-lg text-lg leading-relaxed text-white/60">
              A small bear with an oversized head, expressive glowing eyes and a mischievous streak.
              Wrapped in futuristic tactical armor and cybernetic accessories, PROTOBEAR MK1 patrols the
              digital frontier against malicious actors — cute, confident and fearless.
            </p>

            <blockquote className="mt-8 border-l-2 border-amber/60 pl-5">
              <p className="font-mono text-sm text-amber/90">&ldquo;Not in my house.&rdquo;</p>
              <cite className="mt-1 block font-mono text-[10px] not-italic tracking-[0.25em] text-white/55">
                — MK1, every incident report, cycle 7741
              </cite>
            </blockquote>

            <div className="mt-10 space-y-2">
              {KIT.map((k, i) => (
                <button
                  key={k.id}
                  data-bear-card
                  onMouseEnter={() => {
                    setSel(k.id);
                    audio.play("inspect", 0.7); // weapon-handling clack (§7.2)
                  }}
                  onFocus={() => setSel(k.id)}
                  onClick={() => setSel(k.id)}
                  className={`flex w-full items-center justify-between border-l-2 px-4 py-3 text-left transition-all ${
                    sel === k.id
                      ? "border-cyan bg-cyan/5 text-white"
                      : "border-white/10 text-white/65 hover:border-amber/60 hover:text-white/80"
                  }`}
                >
                  <span className="flex items-center gap-3">
                    <span className="font-mono text-[10px] text-white/55">{String(i + 1).padStart(2, "0")}</span>
                    <span className="font-display text-base font-semibold">{k.label}</span>
                  </span>
                  <span className="font-mono text-[10px] tracking-[0.2em] text-cyan/70">◈</span>
                </button>
              ))}
            </div>
          </div>

          <div
            data-bear-card
            className="relative overflow-hidden rounded-lg border border-cyan/15 bg-charcoal/60 backdrop-blur-sm"
          >
            {/* corner brackets */}
            <span className="absolute left-3 top-3 z-10 h-4 w-4 border-l border-t border-cyan/50" />
            <span className="absolute right-3 top-3 z-10 h-4 w-4 border-r border-t border-cyan/50" />
            <span className="absolute bottom-3 left-3 z-10 h-4 w-4 border-b border-l border-cyan/50" />
            <span className="absolute bottom-3 right-3 z-10 h-4 w-4 border-b border-r border-cyan/50" />
            {/* scan sweep */}
            <div className="pointer-events-none absolute inset-x-0 top-0 h-28 animate-sweep bg-gradient-to-b from-cyan/10 to-transparent" />
            <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_30%,rgb(var(--pb-cyan) /0.12),transparent_60%)]" />
            <AnimatePresence mode="wait">
              <motion.div
                key={item.id}
                initial={{ opacity: 0, scale: 0.98 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.98 }}
                transition={{ duration: 0.3 }}
                className="relative p-8"
              >
                <div className="flex items-center justify-between font-mono text-[10px] tracking-[0.35em] text-amber">
                  <span>EQUIPMENT INSPECTION</span>
                  <span className="text-cyan/60">{item.id.toUpperCase()}-0{KIT.indexOf(item) + 1}</span>
                </div>
                <h3 className="mt-4 font-display text-2xl font-bold">{item.label}</h3>
                <p className="mt-3 leading-relaxed text-white/55">{item.detail}</p>

                {/* holo schematic */}
                <div className="mt-6 grid place-items-center">
                  <Schematic id={item.id} />
                </div>

                {/* spec chips */}
                <div className="mt-5 flex flex-wrap justify-center gap-2">
                  {item.specs.map((s) => (
                    <span
                      key={s}
                      className="rounded-sm border border-cyan/25 bg-cyan/5 px-2.5 py-1 font-mono text-[10px] tracking-[0.15em] text-cyan/80"
                    >
                      {s}
                    </span>
                  ))}
                </div>

                {/* field-origin log — fills the panel's lower register with lore */}
                <div className="mt-6 rounded border border-white/5 bg-black/40 px-4 py-3">
                  <div className="flex items-center gap-2 font-mono text-[10px] tracking-[0.3em] text-white/55">
                    <span className="inline-block h-1.5 w-1.5 animate-blink rounded-full bg-amber" />
                    FIELD ORIGIN
                  </div>
                  <p className="mt-2 font-mono text-[11px] leading-relaxed text-white/55">
                    {item.origin}
                  </p>
                </div>
              </motion.div>
            </AnimatePresence>
          </div>
        </div>
      </div>
    </section>
  );
}
