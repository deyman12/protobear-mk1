import { motion } from "framer-motion";
import { HERO, USERNAME } from "@/lib/constants";
import { DecodeText } from "@/components/ui/DecodeText";

export function Hero() {
  return (
    <section id="top" className="relative flex min-h-screen flex-col justify-center px-5">
      <div className="mx-auto w-full max-w-7xl">
        <motion.p
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.6, delay: 0.1 }}
          className="mb-4 font-mono text-xs tracking-[0.4em] text-amber"
        >
          <DecodeText text={`[ OPERATIVE // @${USERNAME} ]`} delay={0.2} />
        </motion.p>

        <h1 className="max-w-3xl font-display text-5xl font-bold leading-[0.95] tracking-tight sm:text-7xl lg:text-8xl">
          <DecodeText text={HERO.headline} delay={0.35} />
        </h1>

        <p className="mt-6 max-w-xl text-lg text-white/60 sm:text-xl">
          <DecodeText text={HERO.subtitle} delay={1.1} />
        </p>

        <motion.a
          href="#arcade"
          whileHover={{ scale: 1.03 }}
          whileTap={{ scale: 0.97 }}
          className="group mt-10 inline-flex items-center gap-3 border border-cyan/60 bg-cyan/5 px-7 py-4 font-mono text-sm tracking-[0.25em] text-cyan transition-all hover:bg-cyan/15 hover:shadow-[0_0_40px_rgb(var(--pb-cyan) /0.35)]"
        >
          {HERO.cta}
          <span className="transition-transform group-hover:translate-x-1">→</span>
        </motion.a>

        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 1.4 }}
          className="mt-16 flex items-center gap-3 font-mono text-[11px] tracking-[0.3em] text-white/35"
        >
          <span className="inline-block h-2 w-2 animate-blink rounded-full bg-cyan" />
          SYSTEM ONLINE
        </motion.div>
      </div>

      <div className="pointer-events-none absolute bottom-8 left-1/2 -translate-x-1/2 font-mono text-[10px] tracking-[0.4em] text-white/30">
        SCROLL TO ENGAGE ▼
      </div>
    </section>
  );
}
