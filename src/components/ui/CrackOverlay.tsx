import { useEffect, useRef, useState } from "react";

/**
 * SCREEN STRESS easter egg — repeated clicks on a viewport crack its glass.
 * Stage 1: hairline fractures. Stage 2: full shatter web + glitch. The pane
 * self-repairs a few seconds after the abuse stops.
 */

function crackPaths(seedX: number, seedY: number, count: number): string[] {
  const paths: string[] = [];
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2 + Math.random() * 0.9;
    let x = seedX;
    let y = seedY;
    let d = `M ${x.toFixed(0)} ${y.toFixed(0)}`;
    const segs = 3 + Math.floor(Math.random() * 3);
    for (let s = 0; s < segs; s++) {
      const len = 26 + Math.random() * 66;
      const jitter = (Math.random() - 0.5) * 0.9;
      x += Math.cos(a + jitter) * len;
      y += Math.sin(a + jitter) * len;
      d += ` L ${x.toFixed(0)} ${y.toFixed(0)}`;
    }
    paths.push(d);
  }
  return paths;
}

export function useScreenStress(active: boolean) {
  const [stage, setStage] = useState(0);
  const [paths, setPaths] = useState<string[]>([]);
  const [healing, setHealing] = useState(false);
  const timer = useRef<number | null>(null);
  const clicks = useRef<{ n: number; t: number; x: number; y: number }>({ n: 0, t: 0, x: 0, y: 0 });

  useEffect(() => {
    if (!active) {
      setStage(0);
      setPaths([]);
    }
  }, [active]);

  // self-repair after the abuse stops
  useEffect(() => {
    if (stage === 0) return;
    if (timer.current) window.clearTimeout(timer.current);
    setHealing(false);
    timer.current = window.setTimeout(() => {
      setHealing(true);
      window.setTimeout(() => {
        setStage(0);
        setPaths([]);
        setHealing(false);
      }, 500);
    }, 4200);
    return () => {
      if (timer.current) window.clearTimeout(timer.current);
    };
  }, [stage]);

  const register = (e: React.MouseEvent) => {
    const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const now = performance.now();
    const c = clicks.current;
    // reset the chain if the visitor paused
    if (now - c.t > 1100) c.n = 0;
    c.t = now;
    c.n += 1;
    if (c.n === 5 && stage === 0) {
      setPaths(crackPaths(x, y, 7));
      setStage(1);
    } else if (c.n >= 9 && stage === 1) {
      setPaths((p) => [...p, ...crackPaths(x, y, 9)]);
      setStage(2);
    }
  };

  // the parent calls register via its own onClick — expose through data attr
  return { stage, paths, healing, register, bind: { onClick: register } };
}

export function CrackLayer({ stage, paths, healing }: { stage: number; paths: string[]; healing: boolean }) {
  if (stage === 0 || !paths.length) return null;
  return (
    <svg
      aria-hidden
      className={`pointer-events-none absolute inset-0 h-full w-full transition-opacity duration-500 ${
        healing ? "opacity-0" : "opacity-100"
      }`}
      viewBox="0 0 100 100"
      preserveAspectRatio="none"
    >
      {paths.map((d, i) => (
        <path
          key={i}
          d={d}
          fill="none"
          stroke={stage >= 2 ? "rgba(255,255,255,0.85)" : "rgba(255,255,255,0.5)"}
          strokeWidth={stage >= 2 ? 0.45 : 0.3}
          vectorEffect="non-scaling-stroke"
          style={{ filter: "drop-shadow(0 0 2px rgba(180,240,255,0.8))" }}
        />
      ))}
      {stage >= 2 && (
        <g opacity="0.35">
          {paths.map((d, i) => (
            <path key={`w${i}`} d={d} fill="none" stroke="rgba(120,220,255,0.5)" strokeWidth="1.2" vectorEffect="non-scaling-stroke" />
          ))}
        </g>
      )}
    </svg>
  );
}
