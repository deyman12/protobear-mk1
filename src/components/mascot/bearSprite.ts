/**
 * PROTOBEAR pixel sprite — hand-authored frames on a 20×16 grid.
 * Facing right by default; flipped at draw time when flying left.
 *
 * Palette keys: K outline · B fur · D fur shade · L muzzle · N nose
 * C cyan glow · c dim cyan (visor glass) · A amber · G gunmetal · g dark gunmetal
 * W flash white · O thruster orange
 */

export const PALETTE: Record<string, string> = {
  K: "#10131a",
  B: "#7a6350",
  D: "#57453a",
  L: "#d4b489",
  N: "#17100b",
  C: "#3ef0ff",
  c: "#12707e",
  A: "#ffb347",
  G: "#454f5f",
  g: "#272d38",
  W: "#ffffff",
  O: "#ff8a3d",
};

/** Sitting / perched on a card edge. Bottom row = cyan boot soles. */
const PERCH = [
  "...KK........KK....",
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

/** Flying, thruster pulse A. */
const FLY1 = [
  "...KK........KK....",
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
  ".....GG...GG.......",
  "...................",
  ".....CC.....CC.....",
];

/** Flying, thruster pulse B (flicker). */
const FLY2 = [
  "...KK........KK....",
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
  ".....GG...GG.......",
  "...................",
  "....CC.......CC....",
];

/** Firing: white muzzle blast + white-hot visor. */
const FIRE = [
  "...KK........KK....",
  "..KBBK......KBBK...",
  ".KBBBBBBBBBBBBBBK..",
  ".KBcCCCCCCCCCcBK...",
  ".KBcWWWWWWWWWcBK...",
  ".KBBBBBBBBBBLLLLK..",
  ".KBBBBBBBBBBLLLNK..",
  ".KBBBBBBBBBDLLLK...",
  ".KDDDDDDDDDDK......",
  "...KBBAABBBBBBBK...",
  "...KBBBBBGgGgGgGWWW",
  "...KBBBBBBggBBWW...",
  "...KDDDDDDDDDDK....",
  "....GGG...GGG......",
  "....CCC...CCC......",
];

export interface BearFrames {
  perch: HTMLCanvasElement;
  fly1: HTMLCanvasElement;
  fly2: HTMLCanvasElement;
  fire: HTMLCanvasElement;
  cols: number;
  rows: number;
}

function buildFrame(rows: string[], scale: number): HTMLCanvasElement {
  const width = Math.max(...rows.map((r) => r.length));
  const height = rows.length;
  const cv = document.createElement("canvas");
  cv.width = width * scale;
  cv.height = height * scale;
  const ctx = cv.getContext("2d")!;
  rows.forEach((row, y) => {
    for (let x = 0; x < row.length; x++) {
      const color = PALETTE[row[x]];
      if (!color) continue;
      ctx.fillStyle = color;
      ctx.fillRect(x * scale, y * scale, scale, scale);
    }
  });
  return cv;
}

export function buildFrames(scale: number): BearFrames {
  return {
    perch: buildFrame(PERCH, scale),
    fly1: buildFrame(FLY1, scale),
    fly2: buildFrame(FLY2, scale),
    fire: buildFrame(FIRE, scale),
    cols: 20,
    rows: 16,
  };
}
