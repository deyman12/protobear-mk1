import { USERNAME } from "@/lib/constants";

export function Footer() {
  return (
    <footer className="relative border-t border-cyan/15 px-5 py-10">
      <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 font-mono text-[11px] tracking-[0.2em] text-white/35 sm:flex-row">
        <span>© 2026 PROTOBEAR MK1 // DEFENDING THE DIGITAL FRONTIER</span>
        <span className="text-white/50">
          made with{" "}
          <span className="text-[#ff5b5b] text-glow" style={{ textShadow: "0 0 12px rgba(255,91,91,0.6)" }}>
            ♥
          </span>{" "}
          by{" "}
          <a
            href="https://github.com/motebaya"
            target="_blank"
            rel="noreferrer"
            className="text-cyan/80 underline decoration-cyan/30 underline-offset-4 transition-colors hover:text-cyan hover:decoration-cyan"
          >
            motebaya
          </a>
        </span>
        <span className="text-cyan/60">@{USERNAME}</span>
      </div>
    </footer>
  );
}
