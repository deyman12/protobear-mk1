import { useEffect, useRef } from "react";
import type { SpritePalette } from "@/games/void-sweeper/sprites";

/**
 * Renders a pixel grid (the sweeper sprite format) into a small canvas with
 * image-rendering: pixelated. Shared by the bestiary UI and the service card.
 */

export function paletteFor(color: string): SpritePalette {
  return { body: color, dark: "#10131a", glow: "#ffffff", hot: "#ffffff", accent: "#10131a" };
}

export function PixelSprite({
  grid,
  color,
  scale = 3,
  className,
}: {
  grid: readonly string[];
  color: string;
  scale?: number;
  className?: string;
}) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const cv = ref.current;
    if (!cv) return;
    const width = Math.max(...grid.map((r) => r.length));
    cv.width = width * scale;
    cv.height = grid.length * scale;
    const ctx = cv.getContext("2d");
    if (!ctx) return;
    const pal = paletteFor(color);
    const map: Record<string, string> = {
      "#": pal.body,
      o: pal.dark,
      "+": pal.glow,
      "*": pal.hot,
      "-": pal.accent,
    };
    ctx.clearRect(0, 0, cv.width, cv.height);
    grid.forEach((row, y) => {
      for (let x = 0; x < row.length; x++) {
        const c = map[row[x]];
        if (!c) continue;
        ctx.fillStyle = c;
        ctx.fillRect(x * scale, y * scale, scale, scale);
      }
    });
  }, [grid, color, scale]);

  return (
    <canvas
      ref={ref}
      aria-hidden
      className={`[image-rendering:pixelated] ${className ?? ""}`}
      style={{ imageRendering: "pixelated" }}
    />
  );
}
