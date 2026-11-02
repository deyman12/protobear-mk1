import { useEffect, useState } from "react";

export type Quality = "low" | "medium" | "high";

/**
 * Rough capability probe: cores + device memory + reduced motion.
 * Keeps the scene at 60fps by dialing DPR and particle counts.
 */
export function useAdaptiveQuality(): Quality {
  const [quality, setQuality] = useState<Quality>("high");

  useEffect(() => {
    const cores = navigator.hardwareConcurrency ?? 4;
    const mem = (navigator as Navigator & { deviceMemory?: number }).deviceMemory ?? 8;
    const small = window.matchMedia("(max-width: 768px)").matches;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (reduced || cores <= 4 || small) setQuality("low");
    else if (cores <= 8 || mem <= 4) setQuality("medium");
    else setQuality("high");
  }, []);

  return quality;
}
