import { useEffect, useRef, useState } from "react";
import { useInView } from "framer-motion";
import { useReducedMotion } from "@/hooks/useReducedMotion";

const GLYPHS = "01λ<>#/\\|{}[]=+*";

/**
 * Scramble-decode reveal: unresolved characters churn through Grid glyphs and
 * resolve left-to-right when the text enters the viewport. Reduced motion
 * renders the plain string immediately.
 */
export function DecodeText({
  text,
  className = "",
  delay = 0,
}: {
  text: string;
  className?: string;
  delay?: number;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, margin: "-40px" });
  const reduced = useReducedMotion();
  const [out, setOut] = useState(text);

  useEffect(() => {
    if (!inView) return;
    if (reduced) {
      setOut(text);
      return;
    }
    let raf = 0;
    const start = performance.now() + delay * 1000;
    const dur = Math.min(1400, 320 + text.length * 28);
    // safety: if rAF stalls (occluded pane, slow device) the text still resolves
    const bail = window.setTimeout(() => setOut(text), dur + 800 + delay * 1000);

    const tick = (now: number) => {
      const p = Math.min(1, (now - start) / dur);
      if (p <= 0) {
        raf = requestAnimationFrame(tick);
        return;
      }
      const solved = Math.floor(p * text.length);
      let s = "";
      for (let i = 0; i < text.length; i++) {
        const ch = text[i];
        s += i < solved || ch === " " ? ch : GLYPHS[Math.floor(Math.random() * GLYPHS.length)];
      }
      setOut(s);
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => {
      window.clearTimeout(bail);
      cancelAnimationFrame(raf);
    };
  }, [inView, text, reduced, delay]);

  // The churning glyphs are decoration; assistive technology gets the real
  // string immediately. (aria-label is ignored on a generic span, so a
  // screen reader used to read the scramble itself.)
  return (
    <span ref={ref} className={className}>
      <span aria-hidden="true">{out}</span>
      <span className="sr-only">{text}</span>
    </span>
  );
}
