import { useEffect, useRef, useState } from "react";
import { motion, useInView } from "framer-motion";
import { RadarChart } from "./RadarChart";
import { STATS } from "@/lib/constants";
import { formatNumber } from "@/lib/utils";
import { DecodeText } from "@/components/ui/DecodeText";

/** Count up once on reveal, then hand off to a live drifting value. */
function Counter({
  value,
  live,
  suffix = "",
  digits = 0,
}: {
  value: number;
  live?: number;
  suffix?: string;
  digits?: number;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, margin: "-60px" });
  const [n, setN] = useState(0);
  const doneRef = useRef(false);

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
      else doneRef.current = true;
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [inView, value]);

  // phase 2: damp toward the live feed value once the intro count-up is done
  useEffect(() => {
    if (live === undefined) return;
    const id = window.setInterval(() => {
      setN((prev) => (doneRef.current ? prev + (live - prev) * 0.22 : prev));
    }, 140);
    return () => window.clearInterval(id);
  }, [live]);

  return (
    <span ref={ref}>
      {formatNumber(n, digits)}
      {suffix}
    </span>
  );
}

/** Slow drift around a base value — the Grid is never frozen. */
function useLiveDrift(base: number, spread: number, intervalMs = 2600) {
  const [v, setV] = useState(base);
  useEffect(() => {
    const id = window.setInterval(() => {
      setV(base + (Math.random() - 0.5) * 2 * spread);
    }, intervalMs);
    return () => window.clearInterval(id);
  }, [base, spread, intervalMs]);
  return v;
}

/** Monotonic counter — threats only go up while you watch. */
function useLiveCounter(base: number, maxStep: number, intervalMs = 2200) {
  const [v, setV] = useState(base);
  useEffect(() => {
    const id = window.setInterval(() => {
      setV((prev) => prev + 1 + Math.floor(Math.random() * maxStep));
    }, intervalMs);
    return () => window.clearInterval(id);
  }, [maxStep, intervalMs]);
  return v;
}

const STATUS_ROWS = [
  { k: "FIREWALL", base: 100, spread: 0, color: "rgb(var(--pb-cyan))" },
  { k: "ENCRYPTION", base: 98, spread: 1.2, color: "rgb(var(--pb-cyan))" },
  { k: "HONEYPOTS ACTIVE", base: 74, spread: 4.5, color: "rgb(var(--pb-amber))" },
  { k: "ANOMALY SCAN", base: 88, spread: 3.5, color: "rgb(var(--pb-cyan))" },
];

export function MissionControl() {
  const threats = useLiveCounter(STATS[0].value, 3);
  const systems = useLiveDrift(STATS[1].value, 2);
  const response = useLiveDrift(STATS[2].value, 9);
  const uptime = useLiveDrift(STATS[3].value, 0.004);
  const [sysVals, setSysVals] = useState(STATUS_ROWS.map((r) => r.base));

  useEffect(() => {
    const id = window.setInterval(() => {
      setSysVals((prev) =>
        prev.map((v, i) => {
          const { base, spread } = STATUS_ROWS[i];
          if (spread === 0) return 100;
          const next = v + (base - v) * 0.3 + (Math.random() - 0.5) * spread;
          return Math.max(55, Math.min(100, Math.round(next)));
        }),
      );
    }, 2100);
    return () => window.clearInterval(id);
  }, []);

  const liveValues = [threats, systems, response, uptime];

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
          <h2 className="mt-3 font-display text-4xl font-bold sm:text-5xl">
            <DecodeText text="Threat grid online." delay={0.15} />
          </h2>
        </motion.div>

        <div className="mt-14 grid gap-10 lg:grid-cols-[1.3fr_1fr]">
          <div className="grid gap-4 sm:grid-cols-2">
            {STATS.map((s, i) => (
              <motion.div
                key={s.label}
                data-bear-card
                drag
                dragSnapToOrigin
                dragElastic={0.24}
                whileDrag={{ rotate: i % 2 === 0 ? -2.2 : 2.2, scale: 1.04, zIndex: 30 }}
                whileHover={{ scale: 1.015 }}
                initial={{ opacity: 0, y: 24 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "-60px" }}
                transition={{ duration: 0.5, delay: i * 0.1 }}
                className="cursor-grab rounded-lg border border-cyan/15 bg-charcoal/60 p-6 shadow-[0_18px_40px_-24px_rgb(0_0_0/0.8)] backdrop-blur-sm active:cursor-grabbing"
              >
                <div className="flex items-center justify-between font-mono text-[10px] tracking-[0.3em] text-white/40">
                  <span>{s.label.toUpperCase()}</span>
                  <span className="flex items-center gap-1.5 text-cyan/50">
                    <span className="h-1.5 w-1.5 animate-blink rounded-full bg-cyan" />
                    LIVE
                  </span>
                </div>
                <div className="mt-3 font-display text-4xl font-bold text-cyan text-glow">
                  <Counter value={s.value} live={liveValues[i]} suffix={s.suffix} digits={s.value % 1 !== 0 ? 2 : 0} />
                </div>
                <p className="mt-3 text-sm leading-relaxed text-white/45">{s.detail}</p>
              </motion.div>
            ))}

            <div data-bear-card className="rounded-lg border border-cyan/15 bg-charcoal/60 p-6 backdrop-blur-sm sm:col-span-2">
              <div className="flex items-center justify-between font-mono text-[10px] tracking-[0.3em] text-white/40">
                <span>SYSTEM STATUS</span>
                <span className="flex items-center gap-1.5 text-cyan/50">
                  <span className="h-1.5 w-1.5 animate-blink rounded-full bg-cyan" />
                  LIVE
                </span>
              </div>
              <div className="mt-4 space-y-3">
                {STATUS_ROWS.map((row, i) => (
                  <div key={row.k} className="flex items-center gap-4">
                    <span className="w-40 font-mono text-[11px] text-white/50">{row.k}</span>
                    <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/5">
                      <div
                        className="h-full rounded-full transition-[width] duration-1000 ease-out"
                        style={{
                          width: `${sysVals[i]}%`,
                          background: row.color,
                          boxShadow: `0 0 12px ${row.color}`,
                        }}
                      />
                    </div>
                    <span className="w-10 text-right font-mono text-[11px] text-white/60">{sysVals[i]}%</span>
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
