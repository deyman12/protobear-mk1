/**
 * Void sweeper sprite kit — hand-authored pixel grids.
 *
 * Chars: `#` body · `o` outline/dark · `+` glow/emissive · `*` white-hot ·
 * `-` accent · `.` transparent. Colors are applied per type at build time so
 * the bestiary drives the palette.
 */

export interface SpritePalette {
  body: string;
  dark: string;
  glow: string;
  hot: string;
  accent: string;
}

export function buildSprite(grid: readonly string[], pal: SpritePalette, scale: number): HTMLCanvasElement {
  const width = Math.max(...grid.map((r) => r.length));
  const cv = document.createElement("canvas");
  cv.width = width * scale;
  cv.height = grid.length * scale;
  const ctx = cv.getContext("2d")!;
  const map: Record<string, string> = {
    "#": pal.body,
    o: pal.dark,
    "+": pal.glow,
    "*": pal.hot,
    "-": pal.accent,
  };
  grid.forEach((row, y) => {
    for (let x = 0; x < row.length; x++) {
      const color = map[row[x]];
      if (!color) continue;
      ctx.fillStyle = color;
      ctx.fillRect(x * scale, y * scale, scale, scale);
    }
  });
  return cv;
}

/* --------------------------------- player --------------------------------- */

/* chars follow the shared buildSprite mapping: o dark · # body · + glow · - accent */
export const JET = [
  ".......o-.......",
  ".....o#####o....",
  "..o####+++####..",
  "o######+++######",
  "..o####+++####..",
  ".....o#####o....",
  ".......o-.......",
];
export const JET_PALETTE: SpritePalette = {
  body: "#454f5f",
  dark: "#272d38",
  glow: "#3ef0ff",
  hot: "#ffffff",
  accent: "#ffb347",
};

/* --------------------------------- enemies -------------------------------- */

export const ENEMY_SPRITES = {
  drone: [
    "....ooooo....",
    "..oo#####oo..",
    ".o##+++++##o.",
    "o####+++####o",
    "o#o##ooo##o#o",
    ".o#o#o.o#o#o.",
    "...o..o..o...",
  ],
  diver: [
    "o......o.....",
    "oo....oo.....",
    ".oo..ooo.....",
    "..oo####o....",
    "..o####++o...",
    "...o##+o.....",
    "....oo.......",
  ],
  weaver: [
    "o.....o.....o",
    ".o...ooo...o.",
    ".oooo#+#oooo.",
    "..o##+++##o..",
    ".oooo#+#oooo.",
    ".o...ooo...o.",
    "o.....o.....o",
  ],
  tank: [
    "..oooooooooo..",
    ".o##########o.",
    "o##++####++##o",
    "o############o",
    "o-##########-o",
    ".o#o######o#o.",
    "..oo.oooo.oo..",
  ],
  splitter: [
    "...oo...oo...",
    "..o##oo##o...",
    ".o##++++##o..",
    "o##+*++**##o.",
    "o##o++++o##o.",
    ".oo#o##o#oo..",
    "..o..oo..o...",
  ],
  orbiter: [
    "..o..ooo..o..",
    ".o+#o###o+#o.",
    "o.+#######+.o",
    "o-o##+++##o-o",
    "o.+#######+.o",
    ".o+#o###o+#o.",
    "..o..ooo..o..",
  ],
  sniper: [
    "......ooo.....",
    ".oooo#####o...",
    "o###+####+##o.",
    "o-o#########o+",
    "o###+####+##o.",
    ".oooo#####o...",
    "......ooo.....",
  ],
  kamikaze: [
    "......oo......",
    ".....o##o.....",
    "....o##+o.....",
    "..oo#+++#o....",
    ".o##++*++##o..",
    "..oo#+++#o....",
    "....o##o......",
  ],
  bulwark: [
    "o-oo-oo-oo-o..",
    "o############o",
    "o#++++++++++#o",
    "o#++++++++++#o",
    "o############o",
    "o-oo-oo-oo-o..",
    "o############o",
  ],
  phantom: [
    "...o.....o....",
    "..o+o...o+o...",
    ".o#+#o.o#+#o..",
    "o##+#+++#+##o.",
    "o#+#######+#o.",
    ".o#+#ooo#+#o..",
    "..o.o...o.o...",
  ],
} as const;

export type EnemySpriteId = keyof typeof ENEMY_SPRITES;

/* ---------------------------------- bosses --------------------------------- */

export const BOSS_SPRITES = {
  broodkeeper: [
    "......oooooooooooo......",
    "...ooo###############oo.",
    ".oo######o#####o######oo",
    "o#####+######+#######+#o",
    "o###o###########o######o",
    "o##+o###o+++o###o#+###o.",
    "o###o##o+***+o##o#####o.",
    "o##################################o.",
    ".o##o-####o++o####-o##o..",
    "..oo#o####o++o####o#oo...",
    "....oooo##o##o##oooo.....",
    "......o..o..o..o.........",
  ],
  siegebreaker: [
    "..oooooooooooooooooooooo....",
    ".o######################oo..",
    "o##o-####o######o####-o###o.",
    "o#+########################o",
    "o#+####o##*######*##o####+o.",
    "o#########################+o",
    "o##o-###o###++###o###-o###o.",
    ".o####o####o##o####o####o...",
    "..o##o#####o##o#####o##o....",
    "...oo.oo.oo.oo.oo.oo.oo.....",
  ],
} as const;

export type BossSpriteId = keyof typeof BOSS_SPRITES;
