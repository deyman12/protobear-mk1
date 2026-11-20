import { audio } from "@/audio/miniAudio";

/** HUD state a game can push to the React overlay (push only on change). */
export interface GameHud {
  score: number;
  best: number;
  status: string;      // e.g. "WAVE 03" / "DIST 0412M"
  hp?: number;         // 0..1 — optional bar in the overlay
  over: boolean;
  record: boolean;     // new high score this run
  /** structured run metrics — the mission system evaluates these on exit */
  metrics?: Record<string, number>;
}

/** Per-frame context handed to games. Coordinates are CSS pixels. */
export interface Frame {
  ctx: CanvasRenderingContext2D;
  w: number;
  h: number;
  dt: number; // clamped seconds
  t: number;  // total seconds since mount
  keys: Set<string>;
  taps: Set<string>; // keys pressed since last frame (edge, auto-repeat ignored)
  pointer: { x: number; y: number; down: boolean; pressed: boolean };
  typed: string; // printable chars typed since last frame (typing games); consumed + cleared each frame
  /** theme-following palette, read from the sentinel CSS variables at mount */
  palette: { primary: string; secondary: string; hostile: string };
  sfx: typeof audio;
  shake: (px: number) => void; // screen shake, decays automatically
}

export interface Game {
  tick(f: Frame): void;
  dispose?(): void;
}
export type GameFactory = (onHud: (h: Partial<GameHud>) => void) => Game;

/** Handle returned by startCanvasGame — the overlay owns pause and teardown. */
export interface GameHandle {
  stop(): void;
  /** Freezes simulation and input; the canvas keeps its last frame. */
  setPaused(paused: boolean): void;
  isPaused(): boolean;
}

/* ---------------------------------- helpers --------------------------------- */

export const rnd = (a: number, b: number) => a + Math.random() * (b - a);
export const pick = <T,>(arr: T[]): T => arr[Math.floor(Math.random() * arr.length)];

/** Trail-friendly void clear (semi-opaque) or hard clear. */
export function clearVoid(ctx: CanvasRenderingContext2D, w: number, h: number, alpha = 0.4) {
  ctx.globalCompositeOperation = "source-over";
  ctx.fillStyle = `rgba(8,9,12,${alpha})`;
  ctx.fillRect(0, 0, w, h);
}

export function glowRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  color: string,
  glow = 10,
) {
  ctx.save();
  ctx.shadowColor = color;
  ctx.shadowBlur = glow;
  ctx.fillStyle = color;
  ctx.fillRect(x, y, w, h);
  ctx.restore();
}

export function monoText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  size = 14,
  color = "#3ef0ff",
  align: CanvasTextAlign = "center",
  glow = 12,
) {
  ctx.save();
  ctx.font = `600 ${size}px "JetBrains Mono", monospace`;
  ctx.textAlign = align;
  ctx.shadowColor = color;
  ctx.shadowBlur = glow;
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
  ctx.restore();
}

/* --------------------------------- high scores ------------------------------- */

export const HS_EVENT = "pbmk1:hs";

export function getHighScore(id: string): number {
  try {
    const stored = Number(localStorage.getItem(`pbmk1:hs:${id}`) ?? 0);
    // a mangled record must not surface as NaN in the HUD or block new bests
    return Number.isFinite(stored) && stored > 0 ? stored : 0;
  } catch {
    return 0;
  }
}

export function submitScore(id: string, score: number): boolean {
  try {
    const prev = getHighScore(id);
    if (score > prev) {
      localStorage.setItem(`pbmk1:hs:${id}`, String(Math.round(score)));
      window.dispatchEvent(new Event(HS_EVENT));
      return true;
    }
  } catch {
    /* storage unavailable */
  }
  return false;
}

/* ----------------------------------- loop ------------------------------------ */

const PREVENT = new Set([" ", "arrowup", "arrowdown", "arrowleft", "arrowright"]);
const MODIFIERS = new Set(["shift", "control", "alt", "meta", "capslock", "tab"]);

/** True when a keystroke belongs to a text field, not the simulation. */
function isEditable(target: EventTarget | null): boolean {
  const el = target as HTMLElement | null;
  if (!el) return false;
  const tag = el.tagName;
  return tag === "INPUT" || tag === "TEXTAREA" || el.isContentEditable;
}

/**
 * Mounts a game on a canvas: DPR-crisp sizing, pointer/keyboard input,
 * rAF loop with clamped dt (pauses while the tab is hidden). Returns cleanup.
 */
export function startCanvasGame(
  canvas: HTMLCanvasElement,
  create: GameFactory,
  onHud: (h: Partial<GameHud>) => void,
): GameHandle {
  const ctx = canvas.getContext("2d", { alpha: false });
  if (!ctx) return { stop: () => undefined, setPaused: () => undefined, isPaused: () => false };

  const keys = new Set<string>();
  let taps = new Set<string>();
  const pointer = { x: -999, y: -999, down: false, pressed: false };
  let typed = "";
  let w = 0;
  let h = 0;
  let dpr = 1;
  let raf = 0;
  let last = performance.now();
  let t = 0;
  let shake = 0;
  let hidden = document.hidden;
  let paused = false;

  const resize = () => {
    const rect = canvas.getBoundingClientRect();
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    w = Math.max(1, Math.round(rect.width));
    h = Math.max(1, Math.round(rect.height));
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };

  // theme palette — read from the sentinel CSS variables once at mount
  const css = getComputedStyle(document.documentElement);
  const triplet = (name: string, fallback: string) => {
    const v = css.getPropertyValue(name).trim();
    return v ? `rgb(${v.split(/\s+/).join(" ")})` : fallback;
  };
  const palette = {
    primary: triplet("--pb-cyan", "rgb(62 240 255)"),
    secondary: triplet("--pb-amber", "rgb(255 179 71)"),
    hostile: "rgb(255 91 91)",
  };

  const frame = {
    ctx,
    w: 0,
    h: 0,
    dt: 0,
    t: 0,
    keys,
    taps,
    pointer,
    typed: "",
    palette,
    sfx: audio,
    shake(px: number) {
      shake = Math.min(14, shake + px);
    },
  } as Frame;

  const game = create(onHud);

  const onKeyDown = (e: KeyboardEvent) => {
    // never fight a real text field (the typing sim's mobile host input)
    if (isEditable(e.target)) return;
    const k = e.key.toLowerCase();
    if (PREVENT.has(k) || (k.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey)) e.preventDefault();
    keys.add(k);
    // modifiers are not gameplay taps: Tab/Shift must not start a run
    // (audit GAME-003). Space/arrows still count because sft/meta are absent.
    if (!e.repeat && !MODIFIERS.has(k)) taps.add(k);
    if (k.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) typed += k;
  };
  const onTypeEvent = (e: Event) => {
    typed += (e as CustomEvent<string>).detail ?? "";
  };
  const onKeyUp = (e: KeyboardEvent) => keys.delete(e.key.toLowerCase());
  const toLocal = (e: PointerEvent) => {
    const rect = canvas.getBoundingClientRect();
    return { x: e.clientX - rect.left, y: e.clientY - rect.top };
  };
  const onMove = (e: PointerEvent) => {
    const p = toLocal(e);
    pointer.x = p.x;
    pointer.y = p.y;
  };
  const onDown = (e: PointerEvent) => {
    const p = toLocal(e);
    pointer.x = p.x;
    pointer.y = p.y;
    pointer.down = true;
    pointer.pressed = true;
    canvas.setPointerCapture?.(e.pointerId);
  };
  const onUp = () => {
    pointer.down = false;
  };
  const onLeave = () => {
    pointer.down = false;
    pointer.x = -999;
    pointer.y = -999;
  };
  const onVis = () => {
    hidden = document.hidden;
    last = performance.now();
  };

  const ro = new ResizeObserver(resize);
  ro.observe(canvas);
  resize();

  window.addEventListener("keydown", onKeyDown);
  window.addEventListener("keyup", onKeyUp);
  window.addEventListener("pbmk1:type", onTypeEvent);
  canvas.addEventListener("pointermove", onMove);
  canvas.addEventListener("pointerdown", onDown);
  canvas.addEventListener("pointerup", onUp);
  canvas.addEventListener("pointerleave", onLeave);
  document.addEventListener("visibilitychange", onVis);

  const loop = (now: number) => {
    raf = requestAnimationFrame(loop);
    // freeze simulation while hidden or paused — no unfair deaths, no dt
    // explosion, and no keypress queued from the pause screen
    if (hidden || paused) {
      last = now;
      taps = new Set();
      typed = "";
      pointer.pressed = false;
      return;
    }
    let dt = (now - last) / 1000;
    last = now;
    if (dt > 1 / 30) dt = 1 / 30;
    if (dt <= 0) return;
    t += dt;
    frame.w = w;
    frame.h = h;
    frame.dt = dt;
    frame.t = t;
    frame.ctx = ctx;
    frame.typed = typed;
    typed = "";
    // hand this frame's key-tap set to the game, start a fresh accumulator
    // (clearing the shared set in place would empty it before tick sees it)
    frame.taps = taps;
    taps = new Set();

    ctx.save();
    if (shake > 0.2) {
      ctx.translate(rnd(-shake, shake), rnd(-shake, shake));
      shake *= Math.pow(0.0015, dt); // fast decay
    } else {
      shake = 0;
    }
    game.tick(frame);
    ctx.restore();
    pointer.pressed = false;
  };
  raf = requestAnimationFrame(loop);

  return {
    stop() {
      cancelAnimationFrame(raf);
      ro.disconnect();
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      window.removeEventListener("pbmk1:type", onTypeEvent);
      canvas.removeEventListener("pointermove", onMove);
      canvas.removeEventListener("pointerdown", onDown);
      canvas.removeEventListener("pointerup", onUp);
      canvas.removeEventListener("pointerleave", onLeave);
      document.removeEventListener("visibilitychange", onVis);
      game.dispose?.();
    },
    setPaused(next: boolean) {
      paused = next;
      last = performance.now();
    },
    isPaused: () => paused,
  };
}
