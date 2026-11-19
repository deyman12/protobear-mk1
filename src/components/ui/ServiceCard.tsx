import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { audio } from "@/audio/miniAudio";
import { buildFrames } from "@/components/mascot/bearSprite";
import { ACHIEVEMENTS, useUnlockedAchievements } from "@/state/achievements";
import { medalFor, medalSummary, MEDAL_STYLE } from "@/state/commendations";
import { useDiscovered } from "@/state/bestiary";
import { useProgress, clearanceProgress } from "@/state/progress";
import { useShowcaseSelection } from "@/state/showcase";
import { CHARACTERS } from "@/content/characters";
import { GAMES } from "@/content/games";
import { getHighScore, HS_EVENT } from "@/games/engine";
import { BESTIARY, BOSSES } from "@/games/void-sweeper/bestiary";

/**
 * Operative service card — brief §9.6: a branded share card rendered locally
 * on canvas from real terminal state (no screenshot-of-a-table look). The
 * download is a plain data-URL save; nothing leaves the machine.
 */

const W = 1000;
const H = 620;

function triplet(name: string, fallback: string): string {
  const v = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  return v ? `rgb(${v.split(/\s+/).join(" ")})` : fallback;
}

export function ServiceCardButton() {
  const [open, setOpen] = useState(false);
  const unlocked = useUnlockedAchievements();

  return (
    <>
      <button
        onClick={() => {
          audio.play("click");
          setOpen(true);
        }}
        onMouseEnter={() => audio.play("blip", 0.4)}
        className="rounded-sm border border-amber/50 px-4 py-2 font-mono text-[10px] tracking-[0.25em] text-amber transition-all hover:bg-amber/10 hover:shadow-[0_0_20px_rgb(var(--pb-amber) /0.3)]"
      >
        ▣ SERVICE CARD
      </button>
      {open && <ServiceCardModal onClose={() => setOpen(false)} unlockedCount={unlocked.length} />}
    </>
  );
}

function ServiceCardModal({
  onClose,
  unlockedCount,
}: {
  onClose: () => void;
  unlockedCount: number;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [tick, setTick] = useState(0);
  const progress = useProgress();
  const discovered = useDiscovered();
  const { characterId } = useShowcaseSelection();
  const character = CHARACTERS.find((c) => c.id === characterId) ?? CHARACTERS[0];
  const clearance = clearanceProgress(progress.xp);

  useEffect(() => {
    const refresh = () => setTick((v) => v + 1);
    window.addEventListener(HS_EVENT, refresh);
    return () => window.removeEventListener(HS_EVENT, refresh);
  }, []);

  useEffect(() => {
    const cv = canvasRef.current;
    if (!cv) return;
    drawCard(cv, { progress, clearance, discovered: discovered.length, unlockedCount, characterName: character.name });
  }, [tick, progress, clearance, discovered.length, unlockedCount, character.name]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const download = () => {
    const cv = canvasRef.current;
    if (!cv) return;
    audio.play("click");
    const a = document.createElement("a");
    a.download = "protobear-service-card.png";
    a.href = cv.toDataURL("image/png");
    a.click();
  };

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Operative service card"
      onClick={onClose}
      className="fixed inset-0 z-[80] grid place-items-center bg-void/90 p-4 backdrop-blur-sm"
    >
      <div onClick={(e) => e.stopPropagation()} className="w-full max-w-[720px]">
        <canvas
          ref={canvasRef}
          width={W}
          height={H}
          className="w-full rounded-lg border border-cyan/30 shadow-[0_30px_80px_-20px_rgb(0_0_0/0.9)]"
        />
        <div className="mt-4 flex items-center justify-between">
          <span className="font-mono text-[10px] tracking-[0.25em] text-white/55">
            RENDERED LOCALLY · THIS TERMINAL&apos;S STATE
          </span>
          <div className="flex gap-2">
            <button
              onClick={download}
              className="rounded-sm border border-cyan/50 px-4 py-2 font-mono text-[10px] tracking-[0.25em] text-cyan transition-all hover:bg-cyan/10"
            >
              ⭳ DOWNLOAD PNG
            </button>
            <button
              onClick={onClose}
              className="rounded-sm border border-white/20 px-4 py-2 font-mono text-[10px] tracking-[0.25em] text-white/60 transition-colors hover:border-white/50"
            >
              CLOSE ✕
            </button>
          </div>
        </div>
      </div>
    </div>,
    document.body,
  );
}

interface CardState {
  progress: { xp: number; missions: string[] };
  clearance: { level: number; floor: number; ceil: number };
  discovered: number;
  unlockedCount: number;
  characterName: string;
}

function drawCard(cv: HTMLCanvasElement, s: CardState) {
  const ctx = cv.getContext("2d");
  if (!ctx) return;
  const cyan = triplet("--pb-cyan", "rgb(62 240 255)");
  const amber = triplet("--pb-amber", "rgb(255 179 71)");

  // backdrop
  ctx.fillStyle = "#08090c";
  ctx.fillRect(0, 0, W, H);

  // faint sector grid
  ctx.strokeStyle = "rgba(62,240,255,0.05)";
  ctx.lineWidth = 1;
  for (let x = 0; x <= W; x += 40) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, H);
    ctx.stroke();
  }
  for (let y = 0; y <= H; y += 40) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(W, y);
    ctx.stroke();
  }

  // top accent bar
  ctx.fillStyle = cyan;
  ctx.fillRect(0, 0, W, 4);

  // header
  ctx.textBaseline = "alphabetic";
  ctx.fillStyle = cyan;
  ctx.font = '600 13px "JetBrains Mono", monospace';
  ctx.fillText("PROTOBEAR MK1 // SECURE CHANNEL", 40, 46);
  ctx.fillStyle = "rgba(255,255,255,0.4)";
  ctx.textAlign = "right";
  ctx.fillText(new Date().toISOString().slice(0, 10) + " · TERMINAL STATE", W - 40, 46);
  ctx.textAlign = "left";

  ctx.fillStyle = "#ffffff";
  ctx.font = '700 44px "Space Grotesk", sans-serif';
  ctx.fillText("SERVICE RECORD", 40, 104);
  ctx.fillStyle = amber;
  ctx.font = '600 15px "JetBrains Mono", monospace';
  ctx.fillText(`OPERATIVE: ${s.characterName}`, 40, 132);

  // ---- left portrait panel ----
  const px = 40;
  const py = 160;
  const pw = 280;
  const ph = 330;
  ctx.strokeStyle = "rgba(62,240,255,0.35)";
  ctx.lineWidth = 1.5;
  ctx.strokeRect(px, py, pw, ph);
  ctx.fillStyle = "rgba(18,20,26,0.85)";
  ctx.fillRect(px, py, pw, ph);
  // corner ticks
  ctx.strokeStyle = cyan;
  ctx.lineWidth = 2;
  const tick = 14;
  [[px, py, 1, 1], [px + pw, py, -1, 1], [px, py + ph, 1, -1], [px + pw, py + ph, -1, -1]].forEach(
    ([x, y, dx, dy]) => {
      ctx.beginPath();
      ctx.moveTo(x + dx * tick, y);
      ctx.lineTo(x, y);
      ctx.lineTo(x, y + dy * tick);
      ctx.stroke();
    },
  );
  // bear portrait
  const bear = buildFrames(6);
  ctx.imageSmoothingEnabled = false;
  const bx = px + (pw - bear.perch.width) / 2;
  const by = py + (ph - bear.perch.height) / 2 - 14;
  ctx.drawImage(bear.perch, bx, by);
  ctx.fillStyle = "rgba(255,255,255,0.45)";
  ctx.font = '500 10px "JetBrains Mono", monospace';
  ctx.textAlign = "center";
  ctx.fillText("GUARDIAN OF THE GRID", px + pw / 2, py + ph - 22);
  ctx.textAlign = "left";

  // ---- clearance block (right of portrait) ----
  const sx = px + pw + 40;
  ctx.fillStyle = cyan;
  ctx.font = '600 12px "JetBrains Mono", monospace';
  ctx.fillText("CLEARANCE", sx, py + 18);
  ctx.fillStyle = "#ffffff";
  ctx.font = '700 56px "Space Grotesk", sans-serif';
  ctx.fillText(`LVL ${s.clearance.level}`, sx, py + 78);
  // xp bar
  const pct = Math.min(1, (s.progress.xp - s.clearance.floor) / Math.max(1, s.clearance.ceil - s.clearance.floor));
  ctx.fillStyle = "rgba(255,255,255,0.08)";
  ctx.fillRect(sx, py + 96, 560, 8);
  ctx.fillStyle = cyan;
  ctx.fillRect(sx, py + 96, Math.max(4, 560 * pct), 8);
  ctx.fillStyle = "rgba(255,255,255,0.45)";
  ctx.font = '500 11px "JetBrains Mono", monospace';
  ctx.fillText(
    `${s.progress.xp.toLocaleString("en-US")} XP — NEXT LVL AT ${s.clearance.ceil.toLocaleString("en-US")}`,
    sx,
    py + 126,
  );

  // ---- stats rows ----
  const bestBySim: Record<string, number> = {};
  GAMES.forEach((g) => (bestBySim[g.id] = getHighScore(g.id)));
  const medals = medalSummary(bestBySim);
  const rows: [string, string][] = [
    ["MISSIONS CLEARED", `${s.progress.missions.length}`],
    ["COMMENDATIONS", `${s.unlockedCount}/${ACHIEVEMENTS.length}`],
    ["HOSTILES CATALOGED", `${s.discovered}/${BESTIARY.length + BOSSES.length}`],
    ["MEDALS", `${medals.gold} GOLD · ${medals.silver} SILVER · ${medals.bronze} BRONZE`],
  ];
  let ry = py + 170;
  rows.forEach(([k, v], i) => {
    ctx.fillStyle = "rgba(255,255,255,0.35)";
    ctx.font = '500 11px "JetBrains Mono", monospace';
    ctx.fillText(k, sx, ry);
    ctx.fillStyle = i === 0 ? amber : "#ffffff";
    ctx.font = '700 16px "Space Grotesk", sans-serif';
    ctx.textAlign = "right";
    ctx.fillText(v, sx + 560, ry);
    ctx.textAlign = "left";
    ctx.strokeStyle = "rgba(255,255,255,0.07)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(sx, ry + 12);
    ctx.lineTo(sx + 560, ry + 12);
    ctx.stroke();
    ry += 42;
  });

  // ---- per-sim best strip ----
  const stripY = py + ph + 34;
  ctx.fillStyle = cyan;
  ctx.font = '600 11px "JetBrains Mono", monospace';
  ctx.fillText("ARCADE RECORDS", 40, stripY - 12);
  const colW = (W - 80) / GAMES.length;
  GAMES.forEach((g, i) => {
    const x = 40 + i * colW;
    const best = bestBySim[g.id];
    const medal = medalFor(g.id, best);
    ctx.fillStyle = "rgba(255,255,255,0.4)";
    ctx.font = '500 10px "JetBrains Mono", monospace';
    ctx.fillText(g.title, x, stripY + 14);
    ctx.fillStyle = "#ffffff";
    ctx.font = '700 18px "Space Grotesk", sans-serif';
    ctx.fillText(best.toLocaleString("en-US"), x, stripY + 38);
    if (medal) {
      ctx.fillStyle = MEDAL_STYLE[medal].color;
      ctx.font = '600 10px "JetBrains Mono", monospace';
      ctx.fillText(`${MEDAL_STYLE[medal].glyph} ${MEDAL_STYLE[medal].label}`, x, stripY + 58);
    } else {
      ctx.fillStyle = "rgba(255,255,255,0.2)";
      ctx.fillText("— NO MEDAL", x, stripY + 58);
    }
  });

  // scanlines
  ctx.fillStyle = "rgba(255,255,255,0.015)";
  for (let y = 0; y < H; y += 3) ctx.fillRect(0, y, W, 1);

  // footer
  ctx.fillStyle = "rgba(255,255,255,0.3)";
  ctx.font = '500 11px "JetBrains Mono", monospace';
  ctx.textAlign = "center";
  ctx.fillText("OFFLINE · FULLY LOCAL · MADE WITH LOVE BY MOTEBAYA", W / 2, H - 24);
  ctx.textAlign = "left";
}
