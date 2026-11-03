import {
  clearVoid,
  monoText,
  rnd,
  submitScore,
  getHighScore,
  type Frame,
  type GameFactory,
} from "../engine";

/**
 * VOID SWEEPER — horizontal shooter. Fly the MK1 recon jet (it follows your
 * pointer), hold to fire, sweep the glitch-swarm before it sweeps you.
 * Amber cells drop from wrecks: OVERCHARGE — triple shot for 7 seconds.
 */

let CYAN = "rgb(62 240 255)";
let AMBER = "rgb(255 179 71)";
let RED = "rgb(255 91 91)";
const ORANGE = "#ff8a3d";

const JET = [
  ".......gA.......",
  ".....ggggggg....",
  "..gggggCCCgggg..",
  "gggggggCCCgggggg",
  "..gggggCCCgggg..",
  ".....ggggggg....",
  ".......gA.......",
];
const JET_PALETTE: Record<string, string> = { g: "#454f5f", C: "#3ef0ff", A: "#ffb347" };

function buildJet(scale: number): HTMLCanvasElement {
  const w = Math.max(...JET.map((r) => r.length));
  const cv = document.createElement("canvas");
  cv.width = w * scale;
  cv.height = JET.length * scale;
  const ctx = cv.getContext("2d")!;
  JET.forEach((row, y) => {
    for (let x = 0; x < row.length; x++) {
      const color = JET_PALETTE[row[x]];
      if (!color) continue;
      ctx.fillStyle = color;
      ctx.fillRect(x * scale, y * scale, scale, scale);
    }
  });
  return cv;
}

interface Bolt { x: number; y: number; vx: number; vy: number; hostile: boolean }
interface Enemy {
  x: number; y: number; vy: number; baseY: number;
  kind: "drone" | "diver" | "tank";
  hp: number; r: number; score: number; color: string;
  ph: number; fireT: number;
}
interface Cell { x: number; y: number; ph: number } // overcharge pickup
interface Part { x: number; y: number; vx: number; vy: number; life: number; max: number; color: string }

export const createVoidSweeper: GameFactory = (onHud) => {
  let started = false;
  let over = false;
  let record = false;
  let score = 0;
  let best = getHighScore("void-sweeper");
  let hull = 3;
  let invuln = 0;
  let fireT = 0;
  let charge = 0; // overcharge seconds left
  let wave = 1;
  let spawnT = 0.8;
  let firstBurst = true; // front-load the opening so wave 1 never feels empty
  let killsSinceCell = 0;
  let jet: HTMLCanvasElement | null = null;
  let banner = 0; // wave banner timer

  const player = { x: 0, y: 0 };
  const bolts: Bolt[] = [];
  const enemies: Enemy[] = [];
  const cells: Cell[] = [];
  const parts: Part[] = [];
  const stars = Array.from({ length: 60 }, (_, i) => ({ x: (i * 197.3) % 1600, y: (i * 83.7) % 900, z: 0.2 + ((i * 37) % 10) / 10 }));

  const status = () => `WAVE ${wave} // HULL ${hull}/3${charge > 0 ? " // OVERCHARGE" : ""}`;
  const push = () => onHud({ score, best, status: status(), hp: hull / 3, over, record });

  const reset = () => {
    started = false; over = false; record = false;
    score = 0; hull = 3; invuln = 0; charge = 0; wave = 1; spawnT = 0.8; banner = 0;
    firstBurst = true; killsSinceCell = 0;
    bolts.length = 0; enemies.length = 0; cells.length = 0; parts.length = 0;
    push();
  };

  const spawnEnemy = (f: Frame) => {
    const roll = Math.random();
    const kind: Enemy["kind"] = roll < 0.55 ? "drone" : roll < 0.82 ? "diver" : "tank";
    const y = rnd(60, f.h - 60);
    enemies.push({
      x: f.w + 30, y, baseY: y, vy: rnd(-30, 30),
      kind,
      hp: kind === "tank" ? 3 : 1,
      r: kind === "tank" ? 15 : 10,
      score: kind === "tank" ? 300 : kind === "diver" ? 150 : 100,
      color: kind === "tank" ? RED : kind === "diver" ? ORANGE : AMBER,
      ph: rnd(0, Math.PI * 2),
      fireT: rnd(1.5, 3.5),
    });
  };

  const boom = (x: number, y: number, color: string, n = 14) => {
    for (let k = 0; k < n; k++) {
      const a = rnd(0, Math.PI * 2);
      const s = rnd(40, 200);
      parts.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: rnd(0.25, 0.55), max: 0.55, color });
    }
  };

  const hurt = (f: Frame) => {
    if (invuln > 0) return;
    hull -= 1;
    invuln = 1.5;
    charge = 0;
    f.shake(9);
    f.sfx.play("boom");
    if (hull <= 0) {
      hull = 0;
      over = true;
      record = submitScore("void-sweeper", score);
      f.sfx.play("gameover");
      if (record) f.sfx.play("chime");
    }
  };

  return {
    tick(f: Frame) {
      const { ctx, w, h, dt } = f;
      CYAN = f.palette.primary;
      AMBER = f.palette.secondary;
      RED = f.palette.hostile;
      if (!jet) jet = buildJet(Math.max(2, Math.round(h / 160)));
      if (player.x === 0) { player.x = w * 0.16; player.y = h / 2; }

      if (!started) {
        if (f.pointer.pressed || f.keys.has("enter") || f.taps.size > 0) {
          started = true;
          player.x = w * 0.16;
          player.y = h / 2;
          f.sfx.play("click");
        }
      } else if (!over) {
        // ---- player: pointer-follow with damping; arrows/WASD nudge ----
        const tx = f.pointer.x > 0 ? Math.min(w * 0.5, f.pointer.x - 20) : player.x;
        const ty = f.pointer.y > 0 ? f.pointer.y : player.y;
        let kx = 0, ky = 0;
        if (f.keys.has("arrowup") || f.keys.has("w")) ky -= 320;
        if (f.keys.has("arrowdown") || f.keys.has("s")) ky += 320;
        if (f.keys.has("arrowleft") || f.keys.has("a")) kx -= 320;
        if (f.keys.has("arrowright") || f.keys.has("d")) kx += 320;
        player.x = Math.max(30, Math.min(w * 0.55, player.x + ((tx - player.x) * 6 + kx) * dt));
        player.y = Math.max(24, Math.min(h - 24, player.y + ((ty - player.y) * 6 + ky) * dt));

        // ---- waves ----
        const nextWave = 1 + Math.floor(f.t / 22);
        if (nextWave > wave) {
          wave = nextWave;
          banner = 2;
          f.sfx.play("alert");
        }
        spawnT -= dt;
        if (spawnT <= 0) {
          spawnEnemy(f);
          if (firstBurst) {
            // opening formation — the first ten seconds should feel alive
            const lead = enemies[enemies.length - 1];
            for (let k = 1; k <= 2; k++) {
              spawnEnemy(f);
              const e = enemies[enemies.length - 1];
              e.x = lead.x + k * 90;
              e.y = lead.y;
              e.baseY = lead.baseY;
            }
            firstBurst = false;
          }
          if (wave > 2 && Math.random() < 0.3) spawnEnemy(f);
          spawnT = Math.max(0.38, 1.15 - wave * 0.12) * rnd(0.7, 1.3);
        }
        if (banner > 0) banner -= dt;

        // ---- firing ----
        fireT -= dt;
        const holding = f.pointer.down || f.keys.has(" ");
        if (holding && fireT <= 0) {
          fireT = charge > 0 ? 0.07 : 0.14;
          const spread = charge > 0 ? [-90, 0, 90] : [0];
          for (const vy of spread) {
            bolts.push({ x: player.x + 26, y: player.y, vx: 640, vy, hostile: false });
          }
          f.sfx.play("zap", 0.35);
        }
        if (invuln > 0) invuln -= dt;
        if (charge > 0) charge -= dt;

        // ---- bolts ----
        for (let i = bolts.length - 1; i >= 0; i--) {
          const b = bolts[i];
          b.x += b.vx * dt;
          b.y += b.vy * dt;
          if (b.x < -20 || b.x > w + 20 || b.y < -20 || b.y > h + 20) { bolts.splice(i, 1); continue; }
          if (!b.hostile) {
            for (let j = enemies.length - 1; j >= 0; j--) {
              const e = enemies[j];
              if (Math.hypot(e.x - b.x, e.y - b.y) < e.r + 4) {
                bolts.splice(i, 1);
                e.hp -= 1;
                if (e.hp <= 0) {
                  enemies.splice(j, 1);
                  score += e.score;
                  boom(e.x, e.y, e.color);
                  f.sfx.play("pop", 0.8);
                  killsSinceCell += 1;
                  // pity timer: guarantee an overcharge chance within a stretch
                  const drop = Math.random() < 0.12 || killsSinceCell >= 8;
                  if (drop) {
                    cells.push({ x: e.x, y: e.y, ph: 0 });
                    killsSinceCell = 0;
                  }
                } else {
                  f.sfx.play("tick", 0.6);
                }
                break;
              }
            }
          } else if (Math.hypot(player.x - b.x, player.y - b.y) < 14) {
            bolts.splice(i, 1);
            hurt(f);
          }
        }

        // ---- enemies ----
        for (let i = enemies.length - 1; i >= 0; i--) {
          const e = enemies[i];
          e.ph += dt;
          const speed = 90 + wave * 14 + (e.kind === "diver" ? 60 : 0);
          e.x -= speed * dt;
          if (e.kind === "drone") e.y = e.baseY + Math.sin(e.ph * 2.2) * 46;
          else if (e.kind === "diver") e.y += (player.y - e.y) * 0.55 * dt;
          else e.y += Math.sin(e.ph * 1.6) * 130 * dt;
          e.y = Math.max(20, Math.min(h - 20, e.y));

          e.fireT -= dt;
          if (e.fireT <= 0 && e.x < w - 60 && e.x > player.x + 80) {
            e.fireT = rnd(1.8, 4);
            const a = Math.atan2(player.y - e.y, player.x - e.x);
            bolts.push({ x: e.x - 10, y: e.y, vx: Math.cos(a) * 260, vy: Math.sin(a) * 260, hostile: true });
          }

          if (Math.hypot(e.x - player.x, e.y - player.y) < e.r + 12) {
            enemies.splice(i, 1);
            boom(e.x, e.y, e.color);
            hurt(f);
          } else if (e.x < -30) enemies.splice(i, 1);
        }

        // ---- overcharge cells ----
        for (let i = cells.length - 1; i >= 0; i--) {
          const c = cells[i];
          c.x -= 110 * dt;
          c.ph += dt * 4;
          if (Math.hypot(c.x - player.x, c.y - player.y) < 20) {
            cells.splice(i, 1);
            charge = 7;
            score += 50;
            f.sfx.play("chime", 0.7);
          } else if (c.x < -20) cells.splice(i, 1);
        }
      } else if (over && f.pointer.pressed) {
        reset();
      }

      // particles
      for (let i = parts.length - 1; i >= 0; i--) {
        const p = parts[i];
        p.life -= dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vx *= 0.96;
        p.vy *= 0.96;
        if (p.life <= 0) parts.splice(i, 1);
      }

      // ================= render =================
      clearVoid(ctx, w, h, 0.45);

      // parallax stars
      ctx.save();
      for (const s of stars) {
        const sx = ((s.x - f.t * 40 * s.z) % (w + 10) + w + 10) % (w + 10);
        ctx.fillStyle = `rgba(232,236,241,${0.15 + s.z * 0.35})`;
        ctx.fillRect(sx, s.y % h, s.z > 0.7 ? 2 : 1, s.z > 0.7 ? 2 : 1);
      }
      ctx.restore();

      // overcharge cells
      for (const c of cells) {
        ctx.save();
        ctx.translate(c.x, c.y + Math.sin(c.ph) * 4);
        ctx.rotate(c.ph * 0.7);
        ctx.shadowColor = AMBER;
        ctx.shadowBlur = 14;
        ctx.strokeStyle = AMBER;
        ctx.lineWidth = 2;
        ctx.strokeRect(-7, -7, 14, 14);
        ctx.fillStyle = AMBER;
        ctx.fillRect(-3, -3, 6, 6);
        ctx.restore();
      }

      // enemies — glitch squares/diamonds
      for (const e of enemies) {
        ctx.save();
        ctx.translate(e.x, e.y);
        const j = Math.random() < 0.1 ? rnd(-2, 2) : 0;
        ctx.rotate(e.kind === "tank" ? e.ph * 0.8 : Math.PI / 4 + Math.sin(e.ph * 3) * 0.2);
        ctx.shadowColor = e.color;
        ctx.shadowBlur = 12;
        ctx.strokeStyle = e.color;
        ctx.lineWidth = 2;
        if (e.kind === "tank") {
          ctx.strokeRect(-e.r + j, -e.r, e.r * 2, e.r * 2);
          ctx.fillStyle = "rgba(255,59,92,0.25)";
          ctx.fillRect(-e.r + j, -e.r, e.r * 2, e.r * 2);
        } else {
          const r = e.r;
          ctx.beginPath();
          ctx.moveTo(0, -r); ctx.lineTo(r, 0); ctx.lineTo(0, r); ctx.lineTo(-r, 0);
          ctx.closePath();
          ctx.stroke();
          ctx.fillStyle = e.color;
          ctx.globalAlpha = 0.3;
          ctx.fill();
        }
        ctx.restore();
      }

      // bolts
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      for (const b of bolts) {
        ctx.strokeStyle = b.hostile ? RED : CYAN;
        ctx.shadowColor = b.hostile ? RED : CYAN;
        ctx.shadowBlur = 8;
        ctx.lineWidth = b.hostile ? 2 : 2.5;
        ctx.beginPath();
        ctx.moveTo(b.x, b.y);
        ctx.lineTo(b.x - (b.hostile ? 10 : 14), b.y - b.vy * 0.02);
        ctx.stroke();
      }
      // particles
      for (const p of parts) {
        ctx.globalAlpha = p.life / p.max;
        ctx.strokeStyle = p.color;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(p.x - p.vx * 0.03, p.y - p.vy * 0.03);
        ctx.stroke();
      }
      ctx.restore();

      // player jet (blink during i-frames)
      if (started && !over && jet && (invuln <= 0 || Math.floor(f.t * 14) % 2 === 0)) {
        ctx.save();
        ctx.translate(player.x, player.y);
        const tilt = Math.max(-0.3, Math.min(0.3, (f.pointer.y > 0 ? (f.pointer.y - player.y) : 0) * 0.003));
        ctx.rotate(tilt);
        // engine glow
        ctx.save();
        ctx.globalCompositeOperation = "lighter";
        ctx.fillStyle = charge > 0 ? AMBER : CYAN;
        ctx.shadowColor = ctx.fillStyle;
        ctx.shadowBlur = 12;
        const fl = 5 + Math.random() * 7;
        ctx.beginPath();
        ctx.moveTo(-jet.width / 2 + 2, -3);
        ctx.lineTo(-jet.width / 2 - fl, 0);
        ctx.lineTo(-jet.width / 2 + 2, 3);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
        ctx.shadowColor = CYAN;
        ctx.shadowBlur = 12;
        ctx.drawImage(jet, -jet.width / 2, -jet.height / 2);
        ctx.restore();
      }

      // overcharge ring
      if (charge > 0) {
        ctx.save();
        ctx.strokeStyle = AMBER;
        ctx.globalAlpha = 0.5 + 0.3 * Math.sin(f.t * 10);
        ctx.setLineDash([4, 8]);
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(player.x, player.y, 26 + Math.sin(f.t * 6) * 3, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // wave banner
      if (banner > 0) {
        monoText(ctx, `WAVE ${wave}`, w / 2, h * 0.24, 22, AMBER, "center", 14);
      }

      // start / end screens
      if (!started && !over) {
        monoText(ctx, "VOID SWEEPER", w / 2, h * 0.36, 26, CYAN, "center", 16);
        monoText(ctx, "MOVE: POINTER / WASD · HOLD: FIRE · AMBER CELL = OVERCHARGE", w / 2, h * 0.36 + 32, 12, AMBER);
        monoText(ctx, "SWEEP THE GLITCH-SWARM. HULL 3.", w / 2, h * 0.36 + 54, 11, "rgba(232,236,241,0.6)");
        const a = 0.5 + 0.5 * Math.sin(f.t * 5);
        ctx.save();
        ctx.globalAlpha = a;
        monoText(ctx, "CLICK / ANY KEY TO SCRAMBLE", w / 2, h * 0.36 + 88, 12, "rgba(232,236,241,0.85)");
        ctx.restore();
      }
      if (over) {
        ctx.fillStyle = "rgba(8,9,12,0.72)";
        ctx.fillRect(0, 0, w, h);
        monoText(ctx, "JET LOST", w / 2, h * 0.38, 26, RED, "center", 18);
        monoText(ctx, `SCORE ${score}  //  WAVE ${wave}`, w / 2, h * 0.38 + 34, 14, CYAN);
        if (record) monoText(ctx, "◆ NEW RECORD ◆", w / 2, h * 0.38 + 56, 13, AMBER);
        const a = 0.5 + 0.5 * Math.sin(f.t * 5);
        ctx.save();
        ctx.globalAlpha = a;
        monoText(ctx, "CLICK / TAP TO RE-SCRAMBLE", w / 2, h * 0.38 + 88, 12, "rgba(232,236,241,0.8)");
        ctx.restore();
        if (score > best) best = score;
      }

      push();
    },
  };
};
