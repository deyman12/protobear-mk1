import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { KIT, USERNAME } from "@/lib/constants";

export function CharacterProfile() {
  const [sel, setSel] = useState(KIT[0].id);
  const item = KIT.find((k) => k.id === sel)!;

  return (
    <section id="profile" className="relative px-5 py-28">
      <div className="mx-auto max-w-7xl">
        <p className="font-mono text-xs tracking-[0.4em] text-cyan">// 03 — CHARACTER PROFILE</p>
        <h2 className="mt-3 font-display text-4xl font-bold sm:text-5xl">
          Operative <span className="text-amber">@{USERNAME}</span>
        </h2>

        <div className="mt-14 grid gap-10 lg:grid-cols-2">
          <div>
            <p className="max-w-lg text-lg leading-relaxed text-white/60">
              A small bear with an oversized head, expressive glowing eyes and a mischievous streak.
              Wrapped in futuristic tactical armor and cybernetic accessories, PROTOBEAR MK1 patrols the
              digital frontier against malicious actors — cute, confident and fearless.
            </p>

            <div className="mt-10 space-y-2">
              {KIT.map((k) => (
                <button
                  key={k.id}
                  onMouseEnter={() => setSel(k.id)}
                  onFocus={() => setSel(k.id)}
                  onClick={() => setSel(k.id)}
                  className={`flex w-full items-center justify-between border-l-2 px-4 py-3 text-left transition-all ${
                    sel === k.id
                      ? "border-cyan bg-cyan/5 text-white"
                      : "border-white/10 text-white/50 hover:border-amber/60 hover:text-white/80"
                  }`}
                >
                  <span className="font-display text-base font-semibold">{k.label}</span>
                  <span className="font-mono text-[10px] tracking-[0.2em] text-cyan/70">◈</span>
                </button>
              ))}
            </div>
          </div>

          <div data-bear-card className="relative overflow-hidden rounded-lg border border-cyan/15 bg-charcoal/60 backdrop-blur-sm">
            <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_30%,rgba(62,240,255,0.12),transparent_60%)]" />
            <AnimatePresence mode="wait">
              <motion.div
                key={item.id}
                initial={{ opacity: 0, scale: 0.98 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.98 }}
                transition={{ duration: 0.3 }}
                className="relative p-8"
              >
                <div className="font-mono text-[10px] tracking-[0.35em] text-amber">EQUIPMENT INSPECTION</div>
                <h3 className="mt-4 font-display text-2xl font-bold">{item.label}</h3>
                <p className="mt-3 leading-relaxed text-white/55">{item.detail}</p>

                {/* wireframe-ish inspection visualization */}
                <div className="mt-8 grid place-items-center">
                  <svg viewBox="0 0 200 200" className="h-56 w-56 animate-flicker">
                    <circle cx="100" cy="100" r="78" fill="none" stroke="#3ef0ff" strokeOpacity="0.25" strokeDasharray="3 5" />
                    <circle cx="100" cy="100" r="52" fill="none" stroke="#ffb347" strokeOpacity="0.3" />
                    <motion.line
                      x1="100" y1="100" x2="100" y2="22"
                      stroke="#3ef0ff" strokeOpacity="0.6"
                      animate={{ rotate: 360 }}
                      transition={{ duration: 6, repeat: Infinity, ease: "linear" }}
                      style={{ transformOrigin: "100px 100px" }}
                    />
                    <text x="100" y="105" fill="#3ef0ff" fontFamily="monospace" fontSize="9" textAnchor="middle">
                      {item.id.toUpperCase()}
                    </text>
                  </svg>
                </div>
              </motion.div>
            </AnimatePresence>
          </div>
        </div>
      </div>
    </section>
  );
}
