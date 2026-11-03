/**
 * Void sweeper pickups — ten distinct effects, each with its own glyph so a
 * falling cell is identifiable before it is collected.
 */

export type ItemEffect =
  | "spread"   // 3-way fire (8s)
  | "rapid"    // fire interval halved (8s)
  | "laser"    // piercing beam replaces bolts (6s)
  | "homing"   // bolts steer toward enemies (8s)
  | "orbital"  // two damaging orbs orbit the jet (10s)
  | "magnet"   // cells drift to the jet (10s)
  | "slow"     // enemies at 45% speed (6s)
  | "shield"   // absorbs one hit (no timer)
  | "heal"     // +1 hull, instant
  | "nuke";    // instant: 3 damage to everything on screen

export interface ItemDef {
  effect: ItemEffect;
  name: string;
  color: string;
  /** draws the glyph centered on (0,0), radius r */
  draw(ctx: CanvasRenderingContext2D, r: number): void;
}

export const ITEMS: ItemDef[] = [
  {
    effect: "spread", name: "TRI-SHOT", color: "#3ef0ff",
    draw(ctx, r) {
      ctx.beginPath();
      ctx.moveTo(-r, r * 0.6); ctx.lineTo(0, -r); ctx.lineTo(r, r * 0.6);
      ctx.closePath(); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-r * 0.5, r * 0.6); ctx.lineTo(0, 0); ctx.lineTo(r * 0.5, r * 0.6); ctx.stroke();
    },
  },
  {
    effect: "rapid", name: "OVERDRIVE", color: "#ffb347",
    draw(ctx, r) {
      for (const dx of [-r * 0.45, 0, r * 0.45]) {
        ctx.beginPath();
        ctx.moveTo(dx - r * 0.2, -r * 0.6); ctx.lineTo(dx + r * 0.25, 0); ctx.lineTo(dx - r * 0.2, r * 0.6);
        ctx.stroke();
      }
    },
  },
  {
    effect: "laser", name: "LANCE", color: "#ffffff",
    draw(ctx, r) {
      ctx.beginPath(); ctx.moveTo(-r, 0); ctx.lineTo(r, 0); ctx.stroke();
      ctx.beginPath(); ctx.arc(0, 0, r * 0.35, 0, Math.PI * 2); ctx.stroke();
    },
  },
  {
    effect: "homing", name: "SEEKER", color: "#ff8a3d",
    draw(ctx, r) {
      ctx.beginPath();
      ctx.moveTo(r, 0); ctx.lineTo(-r * 0.6, -r * 0.6); ctx.lineTo(-r * 0.2, 0); ctx.lineTo(-r * 0.6, r * 0.6);
      ctx.closePath(); ctx.stroke();
    },
  },
  {
    effect: "orbital", name: "SENTRIES", color: "#3ef0ff",
    draw(ctx, r) {
      ctx.beginPath(); ctx.arc(0, 0, r * 0.85, 0, Math.PI * 2); ctx.stroke();
      for (const a of [0, Math.PI]) {
        ctx.beginPath(); ctx.arc(Math.cos(a) * r * 0.85, Math.sin(a) * r * 0.85, r * 0.28, 0, Math.PI * 2);
        ctx.fillStyle = ctx.strokeStyle as string; ctx.fill();
      }
    },
  },
  {
    effect: "magnet", name: "TRACTOR", color: "#b366ff",
    draw(ctx, r) {
      ctx.beginPath(); ctx.arc(0, -r * 0.15, r * 0.7, Math.PI, 0); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-r * 0.7, -r * 0.15); ctx.lineTo(-r * 0.7, r * 0.5); ctx.moveTo(r * 0.7, -r * 0.15); ctx.lineTo(r * 0.7, r * 0.5);
      ctx.stroke();
    },
  },
  {
    effect: "slow", name: "TAR PIT", color: "#7fa8c0",
    draw(ctx, r) {
      ctx.beginPath(); ctx.moveTo(-r * 0.6, -r); ctx.lineTo(r * 0.6, -r); ctx.lineTo(-r * 0.6, r); ctx.lineTo(r * 0.6, r);
      ctx.closePath(); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-r * 0.45, -r * 0.35); ctx.lineTo(r * 0.45, -r * 0.35); ctx.moveTo(-r * 0.45, r * 0.35); ctx.lineTo(r * 0.45, r * 0.35); ctx.stroke();
    },
  },
  {
    effect: "shield", name: "AEGIS", color: "#9fd4ff",
    draw(ctx, r) {
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const a = (Math.PI / 3) * i - Math.PI / 2;
        const px = Math.cos(a) * r, py = Math.sin(a) * r;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath(); ctx.stroke();
    },
  },
  {
    effect: "heal", name: "FIELD KIT", color: "#9fffcf",
    draw(ctx, r) {
      ctx.beginPath(); ctx.fillRect(-r * 0.25, -r * 0.75, r * 0.5, r * 1.5); ctx.fill();
      ctx.beginPath(); ctx.fillRect(-r * 0.75, -r * 0.25, r * 1.5, r * 0.5); ctx.fill();
    },
  },
  {
    effect: "nuke", name: "PURGE CHARGE", color: "#ff5b5b",
    draw(ctx, r) {
      ctx.beginPath();
      for (let i = 0; i < 10; i++) {
        const a = (Math.PI / 5) * i - Math.PI / 2;
        const rr = i % 2 === 0 ? r : r * 0.45;
        const px = Math.cos(a) * rr, py = Math.sin(a) * rr;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath(); ctx.stroke();
    },
  },
];

export const ITEM_BY_EFFECT: Record<ItemEffect, ItemDef> = Object.fromEntries(
  ITEMS.map((i) => [i.effect, i]),
) as Record<ItemEffect, ItemDef>;
