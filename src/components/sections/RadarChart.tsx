import { useEffect, useRef, useState } from "react";

const BLIPS = [
  { label: "T-019", angle: 32, r: 0.7, sev: "HIGH" },
  { label: "T-023", angle: 140, r: 0.45, sev: "CRITICAL" },
  { label: "T-031", angle: 250, r: 0.62, sev: "HIGH" },
  { label: "T-047", angle: 300, r: 0.3, sev: "MODERATE" },
];

export function RadarChart() {
  const [sweep, setSweep] = useState(0);
  const raf = useRef(0);

  useEffect(() => {
    let last = performance.now();
    const loop = (now: number) => {
      const dt = now - last;
      last = now;
      setSweep((s) => (s + dt * 0.05) % 360);
      raf.current = requestAnimationFrame(loop);
    };
    raf.current = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf.current);
  }, []);

  const R = 130;
  const C = 150;

  return (
    <div className="relative grid place-items-center rounded-lg border border-cyan/15 bg-charcoal/60 p-6 backdrop-blur-sm">
      <div className="mb-4 self-start font-mono text-[10px] tracking-[0.3em] text-white/40">PERIMETER RADAR</div>
      <svg viewBox="0 0 300 300" className="w-full max-w-[300px]">
        {[0.33, 0.66, 1].map((f) => (
          <circle key={f} cx={C} cy={C} r={R * f} fill="none" stroke="rgb(var(--pb-cyan))" strokeOpacity={0.18} />
        ))}
        <line x1={C} y1={C - R} x2={C} y2={C + R} stroke="rgb(var(--pb-cyan))" strokeOpacity={0.12} />
        <line x1={C - R} y1={C} x2={C + R} y2={C} stroke="rgb(var(--pb-cyan))" strokeOpacity={0.12} />

        {/* sweep */}
        <g transform={`rotate(${sweep} ${C} ${C})`}>
          <defs>
            <linearGradient id="sweepGrad" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="rgb(var(--pb-cyan))" stopOpacity="0.35" />
              <stop offset="100%" stopColor="rgb(var(--pb-cyan))" stopOpacity="0" />
            </linearGradient>
          </defs>
          <path d={`M ${C} ${C} L ${C} ${C - R} A ${R} ${R} 0 0 1 ${C + R * Math.sin(0.5)} ${C - R * Math.cos(0.5)} Z`} fill="url(#sweepGrad)" />
        </g>

        {BLIPS.map((b) => {
          const rad = (b.angle * Math.PI) / 180;
          const x = C + Math.cos(rad) * R * b.r;
          const y = C + Math.sin(rad) * R * b.r;
          const color = b.sev === "CRITICAL" ? "#ff5b5b" : b.sev === "HIGH" ? "rgb(var(--pb-amber))" : "rgb(var(--pb-cyan))";
          return (
            <g key={b.label}>
              <circle cx={x} cy={y} r={4} fill={color}>
                <animate attributeName="opacity" values="1;0.3;1" dur="1.6s" repeatCount="indefinite" />
              </circle>
              <text x={x + 8} y={y + 4} fill={color} fontSize="10" fontFamily="monospace">
                {b.label}
              </text>
            </g>
          );
        })}
      </svg>
      <div className="mt-4 w-full self-start font-mono text-[10px] tracking-[0.25em] text-white/35">
        SWEEP · {Math.round(sweep)}° · 4 CONTACTS
      </div>
    </div>
  );
}
