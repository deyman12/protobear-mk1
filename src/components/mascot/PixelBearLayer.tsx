import { useEffect, useRef, useState } from "react";
import { audio } from "@/audio/miniAudio";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { buildFrames, type BearFrames } from "./bearSprite";
import { petStore, usePet, bondProgress, accessoriesFor } from "@/state/pet";

/**
 * The living pixel MK1 — and your companion (brief §8.9). He cruises the
 * margins, perches on cards, hunts them when you go idle, and reacts to
 * YOU: click him to greet (bond, capped daily), feed him treats earned
 * from gameplay, watch him gear up as the bond levels.
 *
 * Decorative layers stay pointer-events-none; the bear canvas itself is the
 * one interactive pixel. Zero React state in the loop — refs + imperative
 * DOM; React state only for the companion card.
 */

type Mode = "enter" | "cruise" | "seek" | "perch" | "windup" | "fire" | "recover";

const CALM_LINES = [
  "all quiet on the grid.",
  "nice click, operative.",
  "threats don't sleep. neither do i.",
  "perimeter: adorable.",
  "i saw that.",
  "status: fluffy. armed.",
];

const HIT_LINES = ["target secured.", "card purged.", "nothing personal."];

const IDLE_MS = 6000;      // idle threshold before hunts begin
const WINDUP_S = 0.45;
const FIRE_S = 0.4;

interface BearState {
  mode: Mode;
  x: number; y: number;
  vx: number; vy: number;
  tx: number; ty: number;
  card: HTMLElement | null;
  timer: number;
  flap: number;
  facing: 1 | -1;
  aggressive: boolean;
  bubbleT: number;
  timeouts: Set<number>;
}

const GREET_LINES = ["nnna! ~", "operative!", "mmrph?", "bear present!", "one treat. maybe."];
const FEED_LINES = ["nyom nyom", "★ delicious", "morale +100", "grrr-ateful."];
const LEVELUP_LINES = ["GEAR UP!", "new threads!", "bond rising!"];
export function PixelBearLayer() {
  const reduced = useReducedMotion();
  const hostRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const bubbleRef = useRef<HTMLDivElement>(null);
  const framesRef = useRef<BearFrames | null>(null);
  const scaleRef = useRef(4);
  const [cardOpen, setCardOpen] = useState(false);
  const pet = usePet();
  // the render loop reads bond state through a ref (no effect re-runs)
  const petRef = useRef(pet);
  petRef.current = pet;

  useEffect(() => {
    const host = hostRef.current;
    const canvas = canvasRef.current;
    if (!host || !canvas) return;
    if (reduced) {
      // designed still: perched in the corner, loops disabled
      const frames = buildFrames(4);
      const ctx = canvas.getContext("2d")!;
      const draw = () => {
        const w = window.innerWidth;
        const h = window.innerHeight;
        canvas.width = frames.perch.width;
        canvas.height = frames.perch.height;
        canvas.style.transform = `translate3d(${w - frames.perch.width - 28}px, ${h - frames.perch.height - 64}px, 0)`;
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(frames.perch, 0, 0);
      };
      draw();
      window.addEventListener("resize", draw);
      return () => window.removeEventListener("resize", draw);
    }

    // ---------- setup ----------
    const ctx = canvas.getContext("2d")!;
    let raf = 0;
    let last = performance.now();
    let t = 0;
    let lastActive = performance.now();
    let lastArcadeOpen = false;

    const s: BearState = {
      mode: "enter",
      x: window.innerWidth + 90,
      y: window.innerHeight * 0.72,
      vx: 0, vy: 0,
      tx: window.innerWidth - 140,
      ty: window.innerHeight * 0.55,
      card: null,
      timer: 1.1,
      flap: 0,
      facing: -1,
      aggressive: false,
      bubbleT: 0,
      timeouts: new Set(),
    };

    const pick = <T,>(arr: T[]): T => arr[Math.floor(Math.random() * arr.length)];
    const later = (fn: () => void, ms: number) => {
      const id = window.setTimeout(() => {
        s.timeouts.delete(id);
        fn();
      }, ms);
      s.timeouts.add(id);
    };

    const markActive = () => {
      lastActive = performance.now();
    };
    const events = ["pointermove", "pointerdown", "keydown", "wheel", "touchstart", "scroll"] as const;
    events.forEach((ev) => window.addEventListener(ev, markActive, { passive: true }));

    // companion reactions (§8.9): feeding + bond level-ups reach him here
    const onFeed = () => {
      say(pick(FEED_LINES), 2);
      audio.play("pickup", 0.9);
      audio.play("land", 0.6);
    };
    const onLevelUp = (e: Event) => {
      say(`${pick(LEVELUP_LINES)} LVL ${(e as CustomEvent<number>).detail}`, 2.6);
      audio.play("chime");
      audio.play("victory", 0.7);
    };
    window.addEventListener("pbmk1:pet-feed", onFeed);
    window.addEventListener("pbmk1:pet-levelup", onLevelUp);
    const onGreet = () => say(pick(GREET_LINES), 1.8);
    window.addEventListener("pbmk1:pet-greet", onGreet);

    const scaleFor = () => (window.innerWidth < 768 ? 3 : 4);
    const ensureFrames = () => {
      const sc = scaleFor();
      if (!framesRef.current || sc !== scaleRef.current) {
        scaleRef.current = sc;
        framesRef.current = buildFrames(sc);
      }
      return framesRef.current;
    };

    const cards = () =>
      Array.from(document.querySelectorAll<HTMLElement>("[data-bear-card]")).filter((el) => {
        const r = el.getBoundingClientRect();
        return r.width > 90 && r.height > 56 && r.top < window.innerHeight - 40 && r.bottom > 40;
      });

    const cardAnchor = (el: HTMLElement) => {
      const r = el.getBoundingClientRect();
      return {
        x: Math.min(window.innerWidth - 30, Math.max(30, r.left + r.width / 2)),
        // feet land just inside the card's top edge so he visibly stands ON it
        y: Math.max(56, Math.min(window.innerHeight - 30, r.top + 8)),
        rect: r,
      };
    };

    const say = (text: string, secs: number) => {
      s.bubbleT = secs;
      if (bubbleRef.current) bubbleRef.current.textContent = text;
    };

    const wanderTo = () => {
      s.tx = window.innerWidth * (0.12 + Math.random() * 0.76);
      s.ty = window.innerHeight * (0.16 + Math.random() * 0.6);
      s.mode = "cruise";
      s.timer = 2.5 + Math.random() * 3;
    };

    const seekCard = () => {
      const list = cards();
      if (!list.length) {
        wanderTo();
        return;
      }
      const el = pick(list);
      s.card = el;
      const a = cardAnchor(el);
      s.tx = a.x;
      s.ty = a.y;
      s.mode = "seek";
      s.timer = 0;
      if (Math.random() < 0.35) audio.play("whoosh", 0.5);
    };

    const startHuntOrMove = () => {
      if (s.aggressive && Math.random() < 0.7) seekCard();
      else if (Math.random() < 0.45) seekCard();
      else wanderTo();
    };

    const attack = (el: HTMLElement) => {
      el.classList.add("pb-hit");
      later(() => el.classList.remove("pb-hit"), 520);
      audio.play("zap");
      later(() => audio.play("pop"), 110);
      // floating damage chip
      const r = el.getBoundingClientRect();
      const dmg = document.createElement("span");
      dmg.className = "pb-dmg";
      dmg.textContent = Math.random() < 0.2 ? "PURGED" : `-${Math.floor(90 + Math.random() * 140)}`;
      dmg.style.left = `${Math.min(window.innerWidth - 90, Math.max(10, r.left + r.width / 2 - 30))}px`;
      dmg.style.top = `${Math.max(56, r.top - 26)}px`;
      host.appendChild(dmg);
      later(() => dmg.remove(), 1000);
      if (Math.random() < 0.35) later(() => say(pick(HIT_LINES), 1.4), 500);
    };

    // ---------- main loop ----------
    const loop = (now: number) => {
      raf = requestAnimationFrame(loop);
      let dt = (now - last) / 1000;
      last = now;
      if (dt > 1 / 20) dt = 1 / 20;
      if (dt <= 0) return;
      t += dt;

      const w = window.innerWidth;
      const h = window.innerHeight;
      const frames = ensureFrames();
      const idleFor = now - lastActive;
      const arcadeOpen = document.body.dataset.arcadeOpen === "1";

      // duck out while a game is running
      if (arcadeOpen !== lastArcadeOpen) {
        lastArcadeOpen = arcadeOpen;
        if (arcadeOpen) {
          s.mode = "cruise";
          s.tx = w + 120;
          s.ty = h * 0.7;
          s.card = null;
        }
      }

      const wasAggressive = s.aggressive;
      s.aggressive = idleFor > IDLE_MS && !arcadeOpen;
      if (wasAggressive && !s.aggressive && s.mode !== "perch") {
        // user came back mid-hunt — play innocent
        if (Math.random() < 0.7) say("..you saw nothing.", 1.6);
        s.card = null;
        if (s.mode === "windup" || s.mode === "fire") {
          s.mode = "recover";
          s.timer = 0.35;
          s.tx = s.x;
          s.ty = s.y - 60;
        }
      }

      // ------- state machine -------
      s.timer -= dt;
      if (s.bubbleT > 0) s.bubbleT -= dt;

      switch (s.mode) {
        case "enter": {
          s.tx = w * 0.72;
          s.ty = h * 0.4;
          if (s.timer <= 0) wanderTo();
          break;
        }
        case "cruise": {
          if (s.timer <= 0) startHuntOrMove();
          break;
        }
        case "seek": {
          if (s.card) {
            const a = cardAnchor(s.card);
            s.tx = a.x;
            s.ty = a.y;
            const d = Math.hypot(a.x - s.x, a.y - s.y);
            if (d < 14) {
              s.mode = "perch";
              s.timer = 2.5 + Math.random() * 3.5;
              audio.play("land", 0.7);
              if (Math.random() < 0.3) say(pick(CALM_LINES), 2.2);
            }
          } else {
            wanderTo();
          }
          break;
        }
        case "perch": {
          if (s.timer <= 0) {
            if (s.aggressive && Math.random() < 0.55) {
              s.mode = "windup";
              s.timer = WINDUP_S;
              say("!", WINDUP_S + FIRE_S);
              audio.play("growl", 0.8);
            } else {
              startHuntOrMove();
            }
          }
          break;
        }
        case "windup": {
          if (s.timer <= 0) {
            s.mode = "fire";
            s.timer = FIRE_S;
            if (s.card) attack(s.card);
          }
          break;
        }
        case "fire": {
          if (s.timer <= 0) {
            s.mode = "recover";
            s.timer = 0.4;
            s.tx = s.x - s.facing * 80;
            s.ty = Math.max(80, s.y - 90);
          }
          break;
        }
        case "recover": {
          if (s.timer <= 0) {
            if (s.aggressive) seekCard();
            else wanderTo();
          }
          break;
        }
      }

      // ------- steering (critically-damped-ish, never snappy) -------
      const baseSpeed =
        s.mode === "seek" ? 240 : s.mode === "recover" ? 170 : s.mode === "cruise" || s.mode === "enter" ? 62 : 150;
      const dx = s.tx - s.x;
      const dy = s.ty - s.y;
      const dist = Math.hypot(dx, dy) || 1;
      const approach = Math.min(baseSpeed, dist * 3.2);
      const dvx = (dx / dist) * approach;
      const dvy = (dy / dist) * approach;
      const k = Math.min(1, dt * 3.4);
      s.vx += (dvx - s.vx) * k;
      s.vy += (dvy - s.vy) * k;
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.x = Math.max(-100, Math.min(w + 100, s.x));
      s.y = Math.max(-60, Math.min(h + 80, s.y));
      if (Math.abs(s.vx) > 12) s.facing = s.vx > 0 ? 1 : -1;
      s.flap += dt;

      // ------- draw -------
      const bob =
        s.mode === "perch" ? Math.round(Math.sin(t * 3) * 1.2) : Math.round(Math.sin(t * 5.2) * 2.4);
      const frame =
        s.mode === "fire"
          ? frames.fire
          : s.mode === "perch" || s.mode === "windup"
            ? frames.perch
            : Math.floor(s.flap * 8) % 2 === 0
              ? frames.fly1
              : frames.fly2;

      const cw = canvas.width;
      const ch = canvas.height;
      if (cw !== frames.perch.width || ch !== frames.perch.height) {
        canvas.width = frames.perch.width;
        canvas.height = frames.perch.height;
      }
      ctx.clearRect(0, 0, cw, ch);
      ctx.save();
      ctx.translate(Math.round(cw / 2), Math.round(ch + bob));
      if (s.facing === -1) ctx.scale(-1, 1);
      const tilt = Math.max(-0.22, Math.min(0.22, s.vx * 0.0011)) * (s.facing === -1 ? -1 : 1);
      ctx.rotate(tilt);
      ctx.drawImage(frame, -Math.round(frames.perch.width / 2), -frames.perch.height);
      // companion gear — bond-level cosmetics drawn onto the sprite (§8.9)
      const gear = accessoriesFor(petRef.current.bond);
      const fw = frames.perch.width;
      const fh = frames.perch.height;
      const px2 = (u: number) => Math.max(2, Math.round(fh * u)); // pixel size helper
      if (gear.some((g) => g.id === "bandana")) {
        ctx.fillStyle = "#ffb347";
        ctx.fillRect(-fw * 0.21, -fh * 0.5, fw * 0.42, px2(0.045));
      }
      if (gear.some((g) => g.id === "headset")) {
        ctx.fillStyle = "#3ef0ff";
        ctx.fillRect(-fw * 0.38, -fh * 0.74, px2(0.05), px2(0.05));
        ctx.fillRect(fw * 0.33, -fh * 0.74, px2(0.05), px2(0.05));
      }
      if (gear.some((g) => g.id === "scarf")) {
        ctx.fillStyle = "#ff8a3d";
        ctx.fillRect(-fw * 0.23, -fh * 0.44, fw * 0.46, px2(0.04));
      }
      if (gear.some((g) => g.id === "tag")) {
        ctx.fillStyle = "#ffd700";
        ctx.fillRect(-fw * 0.06, -fh * 0.36, px2(0.05), px2(0.07));
      }
      if (gear.some((g) => g.id === "visor")) {
        ctx.fillStyle = "#cfeefc";
        ctx.fillRect(-fw * 0.26, -fh * 0.8, fw * 0.52, px2(0.045));
      }
      ctx.restore();

      const px = s.x - cw / 2;
      const py = s.y - ch + bob;
      canvas.style.transform = `translate3d(${Math.round(px)}px, ${Math.round(py)}px, 0)`;

      // bubble rides above the bear
      const bubble = bubbleRef.current;
      if (bubble) {
        if (s.bubbleT > 0 && s.x > -20 && s.x < w + 20) {
          bubble.style.opacity = "1";
          bubble.style.transform = `translate3d(${Math.round(s.x)}px, ${Math.round(s.y - ch - 14)}px, 0) translateX(-50%)`;
        } else {
          bubble.style.opacity = "0";
        }
      }
    };

    raf = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(raf);
      events.forEach((ev) => window.removeEventListener(ev, markActive));
      window.removeEventListener("pbmk1:pet-feed", onFeed);
      window.removeEventListener("pbmk1:pet-levelup", onLevelUp);
      window.removeEventListener("pbmk1:pet-greet", onGreet);
      s.timeouts.forEach((id) => window.clearTimeout(id));
      s.timeouts.clear();
    };
  }, [reduced]);

  // greeting the companion: bond (capped daily) + a spoken line + the card
  const greet = () => {
    audio.play("land", 0.8);
    if (petStore.greet()) {
      audio.play("chime", 0.5);
      window.dispatchEvent(new CustomEvent("pbmk1:pet-greet"));
    }
    setCardOpen((v) => !v);
  };

  return (
    <div ref={hostRef} aria-hidden className="pointer-events-none fixed inset-0 z-40 overflow-hidden">
      <canvas
        ref={canvasRef}
        width={80}
        height={64}
        onPointerDown={greet}
        title="MK1 — your companion"
        className="pb-bear pointer-events-auto absolute left-0 top-0 cursor-pointer will-change-transform"
      />
      <div
        ref={bubbleRef}
        className="pb-bubble absolute left-0 top-0 whitespace-nowrap opacity-0 transition-opacity duration-200 will-change-transform"
      />
      {cardOpen && <CompanionCard onClose={() => setCardOpen(false)} />}
    </div>
  );
}

/** The companion panel: bond level, treats, feeding, earned gear. */
function CompanionCard({ onClose }: { onClose: () => void }) {
  const pet = usePet();
  const bp = bondProgress(pet.bond);
  const gear = accessoriesFor(pet.bond);
  const next = [2, 3, 4, 5, 6].find((l) => l > bp.level);
  const pct = Math.min(100, Math.round(((pet.bond - bp.floor) / Math.max(1, bp.ceil - bp.floor)) * 100));

  return (
    <div
      role="dialog"
      aria-label="Companion bond"
      className="pointer-events-auto absolute bottom-16 right-4 z-50 w-64 rounded-lg border border-cyan/40 bg-void/95 p-4 font-mono shadow-[0_20px_50px_-16px_rgb(0_0_0/0.9)] backdrop-blur-md"
    >
      <div className="flex items-center justify-between text-[10px] tracking-[0.3em]">
        <span className="text-amber">🐻 MK1 — COMPANION</span>
        <button
          onClick={onClose}
          aria-label="Close companion card"
          className="text-white/55 hover:text-white"
        >
          ✕
        </button>
      </div>
      <div className="mt-3 flex items-center justify-between text-[10px] tracking-[0.2em] text-white/65">
        <span>BOND LVL {bp.level}</span>
        <span>{pet.bond} XP</span>
      </div>
      <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-white/5">
        <div className="h-full rounded-full bg-amber shadow-[0_0_10px_rgb(var(--pb-amber))]" style={{ width: `${pct}%` }} />
      </div>
      <div className="mt-1 text-[10px] tracking-[0.15em] text-white/55">
        {next ? `NEXT GEAR AT LVL ${next}` : "MAX BOND — HE'D DIE FOR YOU"}
      </div>

      <button
        onClick={() => {
          if (petStore.feed()) {
            audio.play("pickup");
          } else {
            audio.play("deny", 0.7);
          }
        }}
        className={`mt-3 w-full rounded-sm border px-3 py-2 text-[10px] tracking-[0.25em] transition-all ${
          pet.treats > 0
            ? "border-amber/50 text-amber hover:bg-amber/10"
            : "border-white/10 text-white/55"
        }`}
      >
        ◆ FEED TREAT ({pet.treats})
      </button>
      <p className="mt-2 text-[10px] leading-relaxed tracking-[0.1em] text-white/55">
        treats drop from sims, missions, bosses &amp; medals. {petStore.greetsLeft()} greetings left today.
      </p>

      <div className="mt-3 border-t border-white/10 pt-2.5">
        <div className="text-[10px] tracking-[0.3em] text-white/55">GEAR LOCKER</div>
        <div className="mt-1.5 flex flex-wrap gap-1">
          {gear.length ? (
            gear.map((g) => (
              <span key={g.id} className="rounded-sm border border-cyan/30 bg-cyan/10 px-1.5 py-0.5 text-[10px] tracking-[0.15em] text-cyan">
                {g.name}
              </span>
            ))
          ) : (
            <span className="text-[10px] tracking-[0.15em] text-white/55">LVL 2 UNLOCKS THE BANDANA</span>
          )}
        </div>
      </div>
    </div>
  );
}
