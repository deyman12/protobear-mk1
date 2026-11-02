import { useEffect, useRef, useState } from "react";
import { motion, useInView } from "framer-motion";
import { RadarChart } from "./RadarChart";
import { STATS } from "@/lib/constants";
import { formatNumber } from "@/lib/utils";

function Counter({ value, suffix = "", digits = 0 }: { value: number; suffix?: string; digits?: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, margin: "-60px" });
  const [n, setN] = useState(0);

  useEffect(() => {
    if (!inView) return;
    let raf = 0;
    const start = performance.now();
    const dur = 1400;
    const tick = (now: number) => {
      const t = Math.min((now - start) / dur, 1);
      const eased = 1 - Math.pow(1 - t, 3);
      setN(value * eased);
      if (t < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [inView, value]);

  return (
    <span ref={ref}>
      {formatNumber(n, digits)}
      {suffix}
    </span>
  );
}

export function MissionControl() {
  return (
    <section id="mission" className="relative px-5 py-28">
      <div className="mx-auto max-w-7xl">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-80px" }}
          transition={{ duration: 0.6 }}
        >
          <p className="font-mono text-xs tracking-[0.4em] text-cyan">// 01 — MISSION CONTROL</p>
          <h2 className="mt-3 font-display text-4xl font-bold sm:text-5xl">Threat grid online.</h2>
        </motion.div>

        <div className="mt-14 grid gap-10 lg:grid-cols-[1.3fr_1fr]">
          <div className="grid gap-4 sm:grid-cols-2">
            {STATS.map((s, i) => (
              <motion.div
                key={s.label}
                initial={{ opacity: 0, y: 24 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "-60px" }}
                transition={{ duration: 0.5, delay: i * 0.1 }}
                data-bear-card
                className="rounded-lg border border-cyan/15 bg-charcoal/60 p-6 backdrop-blur-sm"
              >
                <div className="font-mono text-[10px] tracking-[0.3em] text-white/40">{s.label.toUpperCase()}</div>
                <div className="mt-3 font-display text-4xl font-bold text-cyan text-glow">
                  <Counter value={s.value} suffix={s.suffix} digits={s.value % 1 !== 0 ? 2 : 0} />
                </div>
                <p className="mt-3 text-sm leading-relaxed text-white/45">{s.detail}</p>
              </motion.div>
            ))}

            <div data-bear-card className="rounded-lg border border-cyan/15 bg-charcoal/60 p-6 backdrop-blur-sm sm:col-span-2">
              <div className="font-mono text-[10px] tracking-[0.3em] text-white/40">SYSTEM STATUS</div>
              <div className="mt-4 space-y-3">
                {[
                  { k: "FIREWALL", v: 100, c: "#3ef0ff" },
                  { k: "ENCRYPTION", v: 98, c: "#3ef0ff" },
                  { k: "HONEYPOTS ACTIVE", v: 74, c: "#ffb347" },
                  { k: "ANOMALY SCAN", v: 88, c: "#3ef0ff" },
                ].map((row) => (
                  <div key={row.k} className="flex items-center gap-4">
                    <span className="w-40 font-mono text-[11px] text-white/50">{row.k}</span>
                    <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/5">
                      <motion.div
                        initial={{ width: 0 }}
                        whileInView={{ width: `${row.v}%` }}
                        viewport={{ once: true }}
                        transition={{ duration: 1, ease: "easeOut" }}
                        className="h-full rounded-full"
                        style={{ background: row.c, boxShadow: `0 0 12px ${row.c}` }}
                      />
                    </div>
                    <span className="w-10 text-right font-mono text-[11px] text-white/60">{row.v}%</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <RadarChart />
        </div>
      </div>
    </section>
  );
}
