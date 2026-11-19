import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { achievementStore, type Achievement } from "@/state/achievements";
import { audio } from "@/audio/miniAudio";

/**
 * Secure-channel achievement toasts — bottom-right stack, one at a time,
 * each announced with a chirp. Every toast corresponds to a real action the
 * visitor performed (boot, sim launch, archive inspection…).
 */

const VISIBLE_MS = 4200;

export function AchievementToasts() {
  const [current, setCurrent] = useState<Achievement | null>(null);
  const [queue, setQueue] = useState<Achievement[]>([]);
  const seen = useRef<Achievement | null>(null);

  // subscribe to unlocks and keep a FIFO queue
  useEffect(() => {
    const sync = () => {
      const latest = achievementStore.getLatest();
      if (!latest || latest === seen.current) return;
      seen.current = latest;
      setQueue((q) => (q.some((a) => a.id === latest.id) ? q : [...q, latest]));
    };
    sync();
    return achievementStore.subscribe(sync);
  }, []);

  // advance the queue: pop the head and show it
  useEffect(() => {
    if (current || !queue.length) return;
    const [head, ...rest] = queue;
    setQueue(rest);
    setCurrent(head);
  }, [current, queue]);

  // dismissal is scheduled ONLY against the shown achievement — a queue
  // update must never cancel it (this exact bug shipped in round 6 draft:
  // the toast stayed on screen forever)
  useEffect(() => {
    if (!current) return;
    audio.play("chime", 0.55);
    const t = window.setTimeout(() => setCurrent(null), VISIBLE_MS);
    return () => window.clearTimeout(t);
  }, [current]);

  // The toast is the visual twin of the root live region's announcement, so it
  // is hidden from assistive tech to avoid reading every unlock twice.
  return (
    <div aria-hidden="true" className="pointer-events-none fixed bottom-16 right-5 z-[60] flex flex-col items-end gap-2">
      <AnimatePresence>
        {current && (
          <motion.div
            key={current.id}
            initial={{ opacity: 0, x: 40, scale: 0.96 }}
            animate={{ opacity: 1, x: 0, scale: 1 }}
            exit={{ opacity: 0, x: 24 }}
            transition={{ duration: 0.32, ease: "easeOut" }}
            className="rounded-md border border-cyan/45 bg-void/95 px-5 py-3.5 shadow-[0_0_34px_rgb(var(--pb-cyan) /0.2)] backdrop-blur-sm"
          >
            <div className="font-mono text-[10px] tracking-[0.35em] text-amber">
              ◆ ACHIEVEMENT UNLOCKED
            </div>
            <div className="mt-1.5 font-display text-base font-bold tracking-wide text-cyan text-glow">
              {current.name}
            </div>
            <div className="mt-0.5 font-mono text-[10px] tracking-[0.12em] text-white/60">
              {current.hint}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
