import { useSyncExternalStore } from "react";

/**
 * Operative progression — XP, clearance level, mission completion.
 *
 * Anti-farm rules (brief §9.2):
 * - mission rewards are granted once per mission id
 * - score-derived XP is only counted for a sim's best run per session
 */

const KEY = "pbmk1:progress";

export interface ProgressState {
  xp: number;
  missions: string[]; // completed mission ids
}

export interface MissionDef {
  id: string;
  code: string;
  name: string;
  sim: string; // GameId
  objective: string;
  metric: string; // key in the game's HUD metrics
  target: number;
  threat: string;
  xp: number;
}

const listeners = new Set<() => void>();

/** Best score per sim this session — score XP only counts improvements. */
const sessionBest = new Map<string, number>();

function read(): ProgressState {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as { xp?: unknown; missions?: unknown };
      return {
        xp: typeof parsed.xp === "number" ? parsed.xp : 0,
        missions: Array.isArray(parsed.missions)
          ? parsed.missions.filter((m): m is string => typeof m === "string")
          : [],
      };
    }
  } catch {
    /* private mode */
  }
  return { xp: 0, missions: [] };
}

let state: ProgressState = read();

function persist() {
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    /* private mode */
  }
}

function emit() {
  listeners.forEach((fn) => fn());
}

/** Module-level add so scoreXP keeps working when the method is detached. */
function addXP(amount: number) {
  if (amount <= 0) return;
  state = { ...state, xp: state.xp + Math.round(amount) };
  persist();
  emit();
}

export const progressStore = {
  subscribe(fn: () => void) {
    listeners.add(fn);
    return () => {
      listeners.delete(fn);
    };
  },
  getSnapshot: () => state,
  /** Adds XP and returns the new total. */
  addXP(amount: number) {
    addXP(amount);
  },
  /** Marks a mission complete — once per mission id (anti-farm). */
  completeMission(id: string, xp: number) {
    if (state.missions.includes(id)) return false;
    state = { ...state, missions: [...state.missions, id], xp: state.xp + xp };
    persist();
    emit();
    return true;
  },
  /**
   * Score-derived XP — brief §9.2: only a sim's best run per session counts,
   * 10 score → 1 XP, capped per improvement so long runs can't be farmed by
   * replaying the same score. Returns the XP actually granted.
   */
  scoreXP(simId: string, score: number): number {
    const s = Math.round(score);
    if (s <= 0) return 0;
    const prev = sessionBest.get(simId) ?? 0;
    if (s <= prev) return 0;
    const gained = Math.min(Math.ceil((s - prev) / 10), 300);
    sessionBest.set(simId, s);
    addXP(gained);
    return gained;
  },
};

/** Clearance level: soft-step thresholds so early levels come fast. */
export function clearanceFor(xp: number): number {
  const thresholds = [0, 150, 400, 800, 1400, 2200, 3200, 4600, 6500, 9000];
  let level = 1;
  for (let i = 0; i < thresholds.length; i++) {
    if (xp >= thresholds[i]) level = i + 1;
  }
  return level;
}

export function clearanceProgress(xp: number): { level: number; floor: number; ceil: number } {
  const level = clearanceFor(xp);
  const thresholds = [0, 150, 400, 800, 1400, 2200, 3200, 4600, 6500, 9000];
  const floor = thresholds[level - 1] ?? 0;
  const ceil = thresholds[level] ?? floor + 2500;
  return { level, floor, ceil };
}

/** Subscribes to the progress state. */
export function useProgress(): ProgressState {
  return useSyncExternalStore(progressStore.subscribe, progressStore.getSnapshot);
}
