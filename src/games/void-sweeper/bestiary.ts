import { BOSS_SPRITES, ENEMY_SPRITES, type EnemySpriteId } from "./sprites";

/**
 * Void sweeper bestiary — ten enemy archetypes with distinct movement and
 * fire patterns, plus two bosses that take over the wave director every
 * fifth wave.
 */

export type Pattern =
  | "sine"      // drifts in on a sine wave, single bolts
  | "dive"      // homes toward the player's altitude
  | "weaver"    // fast sine, 3-way spread
  | "zigzag"    // slow vertical sawtooth, aimed shots
  | "split"     // drifts; spawns two divers on death
  | "orbit"     // closes to a radius, radial burst on death
  | "sniper"    // stops, telegraphs, fires a fast bolt
  | "kamikaze"  // telegraphs then dashes at the player
  | "bulwark"   // slow wall of HP, heavy slow orbs
  | "phantom";  // flickers invulnerable on a cycle

export interface EnemyType {
  id: string;
  name: string;
  sprite: EnemySpriteId;
  pattern: Pattern;
  hp: number;
  r: number;
  score: number;
  color: string;
  minWave: number;
  weight: number; // relative spawn weight once unlocked
  fireEvery: [number, number];
}

export const BESTIARY: EnemyType[] = [
  { id: "drone", name: "SIGNAL DRONE", sprite: "drone", pattern: "sine", hp: 1, r: 10, score: 100, color: "#ffb347", minWave: 1, weight: 5, fireEvery: [2.2, 4] },
  { id: "diver", name: "TALON DIVER", sprite: "diver", pattern: "dive", hp: 1, r: 9, score: 150, color: "#ff8a3d", minWave: 1, weight: 4, fireEvery: [3, 5] },
  { id: "weaver", name: "WEAVER", sprite: "weaver", pattern: "weaver", hp: 2, r: 11, score: 200, color: "#ffd58a", minWave: 2, weight: 3, fireEvery: [1.8, 3.2] },
  { id: "tank", name: "IRON HUSK", sprite: "tank", pattern: "zigzag", hp: 4, r: 14, score: 300, color: "#c96a3d", minWave: 2, weight: 3, fireEvery: [1.6, 2.8] },
  { id: "splitter", name: "SPLITTER", sprite: "splitter", pattern: "split", hp: 2, r: 11, score: 180, color: "#8ad3ff", minWave: 3, weight: 2, fireEvery: [2.6, 4.4] },
  { id: "orbiter", name: "ORBITER", sprite: "orbiter", pattern: "orbit", hp: 2, r: 11, score: 220, color: "#3ef0ff", minWave: 3, weight: 2, fireEvery: [2.4, 4] },
  { id: "sniper", name: "NULLSNIPER", sprite: "sniper", pattern: "sniper", hp: 2, r: 10, score: 260, color: "#ff5b5b", minWave: 4, weight: 2, fireEvery: [2, 3.4] },
  { id: "kamikaze", name: "RIGHOOK", sprite: "kamikaze", pattern: "kamikaze", hp: 1, r: 9, score: 240, color: "#ff3b5c", minWave: 4, weight: 2, fireEvery: [99, 99] },
  { id: "bulwark", name: "BULWARK", sprite: "bulwark", pattern: "bulwark", hp: 8, r: 15, score: 420, color: "#7fa8c0", minWave: 5, weight: 2, fireEvery: [2.8, 4.2] },
  { id: "phantom", name: "PHANTOM", sprite: "phantom", pattern: "sine", hp: 3, r: 11, score: 350, color: "#b366ff", minWave: 6, weight: 2, fireEvery: [2, 3.6] },
];

export interface BossType {
  id: string;
  name: string;
  sprite: keyof typeof BOSS_SPRITES;
  hp: (cycle: number) => number;
  score: number;
  color: string;
  r: number;
}

export const BOSSES: BossType[] = [
  {
    id: "broodkeeper",
    name: "BROODKEEPER",
    sprite: "broodkeeper",
    hp: (cycle) => 55 + cycle * 22,
    score: 2500,
    color: "#ff8a3d",
    r: 26,
  },
  {
    id: "siegebreaker",
    name: "SIEGEBREAKER",
    sprite: "siegebreaker",
    hp: (cycle) => 80 + cycle * 30,
    score: 4000,
    color: "#ff5b5b",
    r: 28,
  },
];

/** Enemy types unlocked for a given wave (spawn pool). */
export function poolFor(wave: number): EnemyType[] {
  return BESTIARY.filter((t) => t.minWave <= wave);
}

/** Weighted pick among types unlocked for this wave. */
export function pickEnemyType(wave: number): EnemyType {
  const pool = poolFor(wave);
  const total = pool.reduce((s, t) => s + t.weight, 0);
  let roll = Math.random() * total;
  for (const t of pool) {
    roll -= t.weight;
    if (roll <= 0) return t;
  }
  return pool[0];
}

export const spriteOf = (t: EnemyType) => ENEMY_SPRITES[t.sprite];
