import { motion } from "framer-motion";

export function GlitchText({ text, className = "" }: { text: string; className?: string }) {
  return (
    <motion.span
      className={`relative inline-block ${className}`}
      initial={{ opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-80px" }}
      transition={{ duration: 0.6, ease: "easeOut" }}
    >
      <span className="relative z-10">{text}</span>
      <span aria-hidden className="absolute inset-0 -z-0 translate-x-[1px] text-cyan/40">
        {text}
      </span>
      <span aria-hidden className="absolute inset-0 -z-0 -translate-x-[1px] text-amber/30">
        {text}
      </span>
    </motion.span>
  );
}
