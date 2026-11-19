import { useEffect, useRef, useState } from "react";
import { audio } from "@/audio/miniAudio";
import { petStore } from "@/state/pet";

/**
 * Army bear swarm — the right-click menu's absurd payload. Spawns a horde of
 * tinted mini-bears that march across the screen, then cleans up completely.
 * One canvas, one rAF, despawns itself.
 */

const BASE = [
  "....KK........KK....",
  "..KBBK......KBBK...",
  ".KBBBBBBBBBBBBBBK..",
  ".KBcCCCCCCCCCcBK...",
  ".KBcCCCCCCCCCcBK...",
  ".KBBBBBBBBBBLLLLK..",
  ".KBBBBBBBBBBLLLNK..",
  ".KBBBBBBBBBDLLLK...",
  ".KDDDDDDDDDDK......",
  "...KBBAABBBBBBBK...",
  "...KBBBBBGgGgGgGgCK",
  "...KBBBBBBggBBK....",
  "...KDDDDDDDDDDK....",
  "....GGG...GGG......",
  "....CCC...CCC......",
];

// six tinted fur palettes so the army is visibly diverse
const FURS = ["#7a6350", "#e8eef2", "#26282e", "#b98a3a", "#8fce9a", "#d98ab5"];

function buildBear(fur: string, scale: number): HTMLCanvasElement {
  const pal: Record<string, string> = {
    K: "#10131a",
    B: fur,
    D: "#3a2f28",
    L: "#d4b489",
    N: "#17100b",
    C: "#3ef0ff",
    c: "#12707e",
    A: "#ffb347",
    G: "#454f5f",
    g: "#272d38",
  };
  const w = Math.max(...BASE.map((r) => r.length));
  const cv = document.createElement("canvas");
  cv.width = w * scale;
  cv.height = BASE.length * scale;
  const ctx = cv.getContext("2d")!;
  BASE.forEach((row, y) => {
    for (let x = 0; x < row.length; x++) {
      const color = pal[row[x]];
      if (!color) continue;
      ctx.fillStyle = color;
      ctx.fillRect(x * scale, y * scale, scale, scale);
    }
  });
  return cv;
}

interface Bear {
  x: number; y: number; vx: number; vy: number;
  flip: boolean; bob: number; life: number; sprite: HTMLCanvasElement;
}

export function spawnBearSwarm(host: HTMLElement): () => void {
  const cv = document.createElement("canvas");
  cv.className = "pointer-events-none fixed inset-0 z-[85]";
  cv.width = window.innerWidth;
  cv.height = window.innerHeight;
  host.appendChild(cv);
  const ctx = cv.getContext("2d")!;

  const scale = 3;
  const sprites = FURS.map((f) => buildBear(f, scale));
  const W = cv.width;
  const H = cv.height;
  const bears: Bear[] = [];
  for (let i = 0; i < 90; i++) {
    const fromLeft = i % 2 === 0;
    bears.push({
      x: fromLeft ? -60 - Math.random() * 500 : W + 60 + Math.random() * 500,
      y: H * 0.3 + Math.random() * H * 0.6,
      vx: (fromLeft ? 1 : -1) * (90 + Math.random() * 160),
      vy: (Math.random() - 0.5) * 26,
      flip: !fromLeft,
      bob: Math.random() * 6.28,
      life: 0,
      sprite: sprites[i % sprites.length],
    });
  }

  let raf = 0;
  let t = 0;
  let done = false;
  const loop = () => {
    raf = requestAnimationFrame(loop);
    t += 0.016;
    ctx.clearRect(0, 0, W, H);
    let alive = 0;
    for (const b of bears) {
      b.x += b.vx * 0.016;
      b.y += Math.sin(t * 5 + b.bob) * 0.5 + b.vy * 0.016;
      b.life += 0.016;
      if (b.life > 11) continue;
      const off = b.flip ? b.x < W + 80 : b.x > -80;
      if (off) alive += 1;
      ctx.save();
      ctx.translate(b.x, b.y + Math.sin(t * 6 + b.bob) * 3);
      if (b.vx < 0) ctx.scale(-1, 1);
      ctx.drawImage(b.sprite, -b.sprite.width / 2, -b.sprite.height / 2);
      ctx.restore();
    }
    if (!alive && !done) {
      done = true;
      cancelAnimationFrame(raf);
      cv.remove();
    }
  };
  raf = requestAnimationFrame(loop);

  return () => {
    cancelAnimationFrame(raf);
    cv.remove();
  };
}

/** Right-click command palette — suppresses the native menu with themed nonsense. */
type ViewMode = "default" | "warfront" | "skyline";

export function useContextMenu(onChangeView: (v: ViewMode) => void) {
  const host = typeof document !== "undefined" ? document.body : null;
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState({ x: 0, y: 0 });
  const [viewOpen, setViewOpen] = useState(false);
  const [swarmCleanup, setSwarmCleanup] = useState<(() => void) | null>(null);
  const swarmRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    if (!host) return;
    const onContext = (e: MouseEvent) => {
      const el = e.target as HTMLElement;
      if (el.closest("input, textarea, [data-native-menu]")) return;
      e.preventDefault();
      setPos({
        x: Math.min(e.clientX, window.innerWidth - 240),
        y: Math.min(e.clientY, window.innerHeight - 220),
      });
      setViewOpen(false);
      setOpen(true);
      audio.play("blip", 0.5);
    };
    const close = () => setOpen(false);
    window.addEventListener("contextmenu", onContext);
    window.addEventListener("click", close);
    window.addEventListener("blur", close);
    return () => {
      window.removeEventListener("contextmenu", onContext);
      window.removeEventListener("click", close);
      window.removeEventListener("blur", close);
    };
  }, [host]);

  useEffect(() => () => swarmRef.current?.(), []);

  const spawnSwarm = () => {
    if (swarmRef.current || !host) return;
    audio.play("growl");
    const cleanup = spawnBearSwarm(host);
    swarmRef.current = cleanup;
    window.setTimeout(() => {
      swarmRef.current?.();
      swarmRef.current = null;
      setSwarmCleanup(null);
    }, 12000);
    setSwarmCleanup(() => cleanup);
  };

  const menu =
    open && host ? (
      <div
        className="fixed z-[95] w-56 overflow-hidden rounded-md border border-cyan/40 bg-void/95 font-mono text-[11px] shadow-[0_0_34px_rgba(0,0,0,0.6)] backdrop-blur-sm"
        style={{ left: pos.x, top: pos.y }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="border-b border-cyan/15 px-3 py-2 text-[10px] tracking-[0.3em] text-cyan/60">
          GRID COMMAND
        </div>
        <button
          onClick={() => {
            audio.play("click");
            spawnSwarm();
            setOpen(false);
          }}
          className="block w-full px-3 py-2.5 text-left text-white/70 transition-colors hover:bg-cyan/10 hover:text-cyan"
        >
          🐻 SPAWN ARMY BEAR
        </button>
        <button
          onClick={() => {
            audio.play("click");
            if (petStore.feed()) {
              window.dispatchEvent(new CustomEvent("pbmk1:pet-feed"));
            } else {
              audio.play("deny", 0.8);
            }
            setOpen(false);
          }}
          className="block w-full px-3 py-2.5 text-left text-white/70 transition-colors hover:bg-amber/10 hover:text-amber"
        >
          ◆ GIVE MK1 A TREAT
        </button>
        <button
          onClick={() => setViewOpen((v) => !v)}
          className="block w-full px-3 py-2.5 text-left text-white/70 transition-colors hover:bg-cyan/10 hover:text-cyan"
        >
          🗺 CHANGE VIEW ▸
        </button>
        {viewOpen && (
          <div className="border-t border-cyan/10 bg-black/40">
            {(
              [
                ["default", "DEFAULT GRID"],
                ["warfront", "WARFRONT"],
                ["skyline", "CITADEL SKYLINE"],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                onClick={() => {
                  audio.play("toggle");
                  onChangeView(id);
                  setOpen(false);
                }}
                className="block w-full px-5 py-2 text-left text-white/65 transition-colors hover:bg-cyan/10 hover:text-cyan"
              >
                {label}
              </button>
            ))}
          </div>
        )}
        {swarmCleanup && (
          <button
            onClick={() => {
              swarmRef.current?.();
              swarmRef.current = null;
              setSwarmCleanup(null);
              setOpen(false);
            }}
            className="block w-full border-t border-cyan/10 px-3 py-2.5 text-left text-white/55 transition-colors hover:bg-cyan/10 hover:text-white/70"
          >
            ✕ DISPERSE THE BEARS
          </button>
        )}
        <div className="border-t border-cyan/10 px-3 py-1.5 text-[10px] tracking-[0.25em] text-white/55">
          PROTOBEAR COMMAND v1.0
        </div>
      </div>
    ) : null;

  return { menu, open };
}
