import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { THREATS } from "@/lib/constants";
import { DecodeText } from "@/components/ui/DecodeText";

const SEV_COLOR: Record<string, string> = {
  LOW: "rgb(var(--pb-cyan))",
  MODERATE: "#7dd3fc",
  HIGH: "rgb(var(--pb-amber))",
  CRITICAL: "#ff5b5b",
};

export function ThreatIntelligence() {
  const [active, setActive] = useState(THREATS[0].id);
  const selected = THREATS.find((t) => t.id === active)!;

  return (
    <section id="intel" className="relative px-5 py-28">
      <div className="mx-auto max-w-7xl">
        <p className="font-mono text-xs tracking-[0.4em] text-cyan">// 02 — THREAT INTELLIGENCE</p>
        <h2 className="mt-3 font-display text-4xl font-bold sm:text-5xl">
          <DecodeText text="Active incursions." delay={0.15} />
        </h2>

        <div className="mt-14 grid gap-8 lg:grid-cols-[1fr_1.2fr]">
          {/* list — interactive selection */}
          <div className="space-y-3">
            {THREATS.map((t) => (
              <button
                key={t.id}
                data-bear-card
                onClick={() => setActive(t.id)}
                className={`w-full rounded-lg border px-5 py-4 text-left transition-all ${
                  active === t.id
                    ? "border-cyan/60 bg-cyan/10 shadow-[0_0_30px_rgb(var(--pb-cyan) /0.15)]"
                    : "border-white/10 bg-charcoal/40 hover:border-cyan/30"
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-mono text-xs tracking-[0.2em] text-white/50">{t.id}</span>
                  <span className="font-mono text-[10px] tracking-[0.2em]" style={{ color: SEV_COLOR[t.severity] }}>
                    {t.severity}
                  </span>
                </div>
                <div className="mt-2 font-display text-lg font-semibold text-white/90">{t.name}</div>
                <div className="mt-1 font-mono text-[11px] text-white/40">{t.code} · {t.vector}</div>
              </button>
            ))}
          </div>

          {/* scanner */}
          <div data-bear-card className="relative overflow-hidden rounded-lg border border-cyan/15 bg-black/50 p-7">
            <div className="pointer-events-none absolute inset-x-0 top-0 h-24 animate-sweep bg-gradient-to-b from-cyan/10 to-transparent" />
            <AnimatePresence mode="wait">
              <motion.div
                key={selected.id}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -12 }}
                transition={{ duration: 0.35 }}
              >
                <div className="font-mono text-[10px] tracking-[0.35em] text-cyan">SCANNING TARGET</div>
                <h3 className="mt-3 font-display text-3xl font-bold">{selected.name}</h3>
                <div className="mt-6 grid grid-cols-2 gap-5 font-mono text-xs">
                  <Field label="THREAT CODE" value={selected.code} />
                  <Field label="ORIGIN IP" value={selected.origin} />
                  <Field label="VECTOR" value={selected.vector} />
                  <Field label="SEVERITY" value={selected.severity} color={SEV_COLOR[selected.severity]} />
                </div>

                <div className="mt-7">
                  <div className="font-mono text-[10px] tracking-[0.3em] text-white/40">COUNTERMEASURE</div>
                  <div className="mt-3 h-2 overflow-hidden rounded-full bg-white/5">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: selected.status === "NEUTRALIZED" ? "100%" : selected.status === "CONTAINED" ? "65%" : "35%" }}
                      transition={{ duration: 1, ease: "easeOut" }}
                      className="h-full rounded-full bg-cyan"
                      style={{ boxShadow: "0 0 14px rgb(var(--pb-cyan))" }}
                    />
                  </div>
                  <div className="mt-3 flex items-center justify-between font-mono text-[11px]">
                    <span className="text-white/50">STATUS</span>
                    <span className={selected.status === "NEUTRALIZED" ? "text-cyan" : selected.status === "CONTAINED" ? "text-amber" : "text-white/70"}>
                      {selected.status}
                    </span>
                  </div>
                </div>
              </motion.div>
            </AnimatePresence>
          </div>
        </div>
      </div>
    </section>
  );
}

function Field({ label, value, color }: { label: string; value: string; color?: string }) {
  return (
    <div className="rounded border border-white/5 bg-white/[0.02] px-4 py-3">
      <div className="text-[9px] tracking-[0.25em] text-white/35">{label}</div>
      <div className="mt-1 text-sm" style={{ color: color ?? "#e8ecf1" }}>{value}</div>
    </div>
  );
}
