import { useEffect, useRef, useState } from "react";
import { USERNAME } from "@/lib/constants";

const LINES = [
  `> connecting to grid://protobear.mk1 ...`,
  `> auth handshake ......... OK`,
  `> firewall: MASSIVE (compressed, cute)`,
  `> scanning perimeter for malicious actors ...`,
  `> 4 threats detected — deploying countermeasures.`,
  `> status: DEFENDING THE DIGITAL FRONTIER.`,
];

interface Entry { text: string; done: boolean }

export function Terminal() {
  const [lines, setLines] = useState<Entry[]>([]);
  const [progress, setProgress] = useState(0);
  const idx = useRef(0);
  const timer = useRef<number | null>(null);

  useEffect(() => {
    let char = 0;
    const tick = () => {
      const line = LINES[idx.current];
      if (char <= line.length) {
        setLines((prev) => {
          const next = [...prev];
          next[idx.current] = { text: line.slice(0, char), done: false };
          return next;
        });
        char++;
        timer.current = window.setTimeout(tick, 16 + Math.random() * 26);
      } else {
        idx.current++;
        if (idx.current < LINES.length) {
          setLines((prev) => {
            const next = [...prev];
            next[idx.current - 1] = { text: LINES[idx.current - 1], done: true };
            return next;
          });
          char = 0;
          setProgress(idx.current / LINES.length);
          timer.current = window.setTimeout(tick, 220);
        } else {
          setProgress(1);
        }
      }
    };
    timer.current = window.setTimeout(tick, 300);
    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
  }, []);

  return (
    <div className="w-full max-w-2xl overflow-hidden rounded-lg border border-cyan/25 bg-black/60 shadow-[0_0_40px_rgb(var(--pb-cyan) /0.12)]">
      <div className="flex items-center gap-2 border-b border-cyan/20 px-4 py-2">
        <span className="h-2.5 w-2.5 rounded-full bg-amber" />
        <span className="h-2.5 w-2.5 rounded-full bg-cyan" />
        <span className="h-2.5 w-2.5 rounded-full bg-white/20" />
        <span className="ml-2 font-mono text-[11px] tracking-widest text-white/40">
          {USERNAME}@grid:~$
        </span>
      </div>
      <div className="min-h-[11rem] px-4 py-4 font-mono text-[12px] leading-6 sm:text-sm">
        {lines.map((l, i) => (
          <div key={i} className={l.done ? "text-white/45" : "text-cyan text-glow"}>
            {l.text}
            {i === lines.length - 1 && !l.done && <span className="animate-blink">▊</span>}
          </div>
        ))}
        {progress === 1 && <div className="text-amber">{">"} system ready. welcome back.</div>}
      </div>
      <div className="h-px w-full bg-cyan/10">
        <div
          className="h-px bg-cyan transition-[width] duration-300"
          style={{ width: `${progress * 100}%` }}
        />
      </div>
    </div>
  );
}
