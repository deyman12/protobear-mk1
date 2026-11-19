import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { THREATS } from "@/lib/constants";
import { DecodeText } from "@/components/ui/DecodeText";
import { audio } from "@/audio/miniAudio";
import { MISSIONS } from "@/content/missions";
import { useShell } from "@/os/shell";
import { useProgress } from "@/state/progress";
import { launchIntent } from "@/state/launchIntent";

const SEV_COLOR: Record<string, string> = {
  LOW: "rgb(var(--pb-cyan))",
  MODERATE: "#7fd4fc",
  HIGH: "rgb(var(--pb-amber))",
  CRITICAL: "#ff5b5b",
};

/** The mission that targets this threat, if any (missions reference "T-0XX · name"). */
function missionFor(threatId: string) {
  return MISSIONS.find((m) => m.threat.startsWith(threatId));
}

export function ThreatIntelligence() {
  const [active, setActive] = useState(THREATS[0].id);
  const selected = THREATS.find((t) => t.id === active)!;
  const { embedded } = useShell();
  const progress = useProgress();
  const linked = missionFor(selected.id);
  const linkedDone = !!linked && progress.missions.includes(linked.id);

  const deploy = (threatId: string) => {
    const m = missionFor(threatId);
    audio.play("deploy", 0.9);
    if (m) {
      launchIntent.set(m.sim);
      window.dispatchEvent(new CustomEvent("pbmk1:launch-sim", { detail: m.sim }));
    }
    if (embedded) {
      // OS mode: raise the arcade app — it consumes the pending intent on mount
      void import("@/os/osStore").then(({ osStore }) => osStore.open("arcade"));
    } else {
      document.getElementById("arcade")?.scrollIntoView({ behavior: "smooth" });
    }
  };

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
                  <span className="font-mono text-xs tracking-[0.2em] text-white/65">{t.id}</span>
                  <span className="font-mono text-[10px] tracking-[0.2em]" style={{ color: SEV_COLOR[t.severity] }}>
                    {t.severity}
                  </span>
                </div>
                <div className="mt-2 font-display text-lg font-semibold text-white/90">{t.name}</div>
                <div className="mt-1 font-mono text-[11px] text-white/55">{t.code} · {t.vector}</div>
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
                  <div className="font-mono text-[10px] tracking-[0.3em] text-white/55">COUNTERMEASURE</div>
                  <div className="mt-3 h-2 overflow-hidden rounded-full bg-white/5">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: linkedDone ? "100%" : selected.status === "NEUTRALIZED" ? "100%" : selected.status === "CONTAINED" ? "65%" : "35%" }}
                      transition={{ duration: 1, ease: "easeOut" }}
                      className="h-full rounded-full bg-cyan"
                      style={{ boxShadow: "0 0 14px rgb(var(--pb-cyan))" }}
                    />
                  </div>
                  <div className="mt-3 flex items-center justify-between font-mono text-[11px]">
                    <span className="text-white/65">STATUS</span>
                    <span className={linkedDone ? "text-cyan" : selected.status === "NEUTRALIZED" ? "text-cyan" : selected.status === "CONTAINED" ? "text-amber" : "text-white/70"}>
                      {linkedDone ? "NEUTRALIZED BY YOU" : selected.status}
                    </span>
                  </div>
                </div>

                {/* linked operation — the real counter-play (brief §8.4) */}
                {linked && (
                  <div className="mt-6 rounded border border-amber/30 bg-amber/5 px-4 py-3">
                    <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-[10px] tracking-[0.25em]">
                      <span className="text-amber">LINKED OP — {linked.code}</span>
                      <span className={linkedDone ? "text-cyan" : "text-white/55"}>
                        {linkedDone ? "◆ CLEARED" : `REWARD +${linked.xp} XP`}
                      </span>
                    </div>
                    <div className="mt-1.5 font-mono text-[10px] tracking-[0.15em] text-white/65">
                      SIM: <span className="text-cyan">{linked.simName}</span> · RECOMMENDED:{" "}
                      <span className="text-cyan">{linked.recommended}</span>
                    </div>
                    <button
                      onClick={() => deploy(selected.id)}
                      onMouseEnter={() => audio.play("blip", 0.5)}
                      className={`mt-3 rounded-sm border px-4 py-2 font-mono text-[10px] tracking-[0.3em] transition-all ${
                        linkedDone
                          ? "border-white/15 text-white/55 hover:border-cyan/40 hover:text-cyan"
                          : "border-amber/50 text-amber hover:bg-amber/10 hover:shadow-[0_0_20px_rgb(var(--pb-amber)/0.3)]"
                      }`}
                    >
                      {linkedDone ? "▸ REDEPLOY TO SIM" : "▸ DEPLOY COUNTERMEASURE"}
                    </button>
                  </div>
                )}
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
      <div className="text-[10px] tracking-[0.25em] text-white/55">{label}</div>
      <div className="mt-1 text-sm" style={{ color: color ?? "#e8ecf1" }}>{value}</div>
    </div>
  );
}
