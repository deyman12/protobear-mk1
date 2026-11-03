import { motion } from "framer-motion";
import { FINAL, USERNAME } from "@/lib/constants";
import { Terminal } from "@/components/ui/Terminal";
import { DecodeText } from "@/components/ui/DecodeText";

export function FinalSection() {
  return (
    <section id="enter" className="relative flex min-h-screen flex-col items-center justify-center px-5 py-32 text-center">
      <motion.h2
        initial={{ opacity: 0, scale: 0.95 }}
        whileInView={{ opacity: 1, scale: 1 }}
        viewport={{ once: true, margin: "-100px" }}
        transition={{ duration: 0.8, ease: "easeOut" }}
        className="max-w-4xl font-display text-4xl font-bold leading-tight tracking-tight sm:text-6xl"
      >
        <DecodeText text={FINAL.headline} delay={0.2} />
      </motion.h2>

      <p className="mt-6 font-mono text-sm tracking-[0.3em] text-amber">@{USERNAME}</p>

      <div data-bear-card className="mt-14 grid w-full place-items-center px-4">
        <Terminal />
      </div>

      <motion.a
        href="#top"
        whileHover={{ scale: 1.03 }}
        className="mt-14 border border-cyan/50 px-8 py-4 font-mono text-sm tracking-[0.25em] text-cyan transition-all hover:bg-cyan/10 hover:shadow-[0_0_40px_rgb(var(--pb-cyan) /0.3)]"
      >
        RETURN TO BASE ▲
      </motion.a>
    </section>
  );
}
