import { useSyncExternalStore } from "react";
import { petStore } from "@/state/pet";

/**
 * Achievement system — real triggers only, persisted per browser, announced
 * through the toast component (components/ui/AchievementToasts.tsx).
 * Unlocks also pay the companion: +10 bond, +2 treats (brief §8.9).
 */

export interface Achievement {
  id: string;
  name: string;
  hint: string;
}

export const ACHIEVEMENTS: Achievement[] = [
  { id: "operative-online", name: "OPERATIVE ONLINE", hint: "Complete a cold boot" },
  { id: "sim-operator", name: "SIM OPERATOR", hint: "Launch a training sim" },
  { id: "mission-clear", name: "MISSION CLEAR", hint: "Complete an active mission" },
  { id: "daily-op", name: "DAILY OPERATIVE", hint: "Clear the daily directive" },
  { id: "xenologist", name: "XENOLOGIST", hint: "Catalog 6 hostile signatures" },
  { id: "sentinel-scholar", name: "SENTINEL SCHOLAR", hint: "Inspect a guardian variant" },
  { id: "world-walker", name: "WORLD WALKER", hint: "Change the sector theme" },
  { id: "regular", name: "REGULAR", hint: "Return to the Grid" },
  { id: "archivist", name: "ARCHIVIST", hint: "Read every field-manual dossier" },
  { id: "elite-operator", name: "ELITE OPERATOR", hint: "Reach ELITE mastery in any sim" },
  { id: "contractor", name: "CONTRACTOR", hint: "Complete a weekly contract" },
];

const KEY = "pbmk1:achievements";
const listeners = new Set<() => void>();

function read(): string[] {
  try {
    const raw = localStorage.getItem(KEY);
    const arr = raw ? JSON.parse(raw) : [];
    return Array.isArray(arr) ? arr.filter((x) => typeof x === "string") : [];
  } catch {
    return [];
  }
}

let unlocked: string[] = read();
let latest: Achievement | null = null;

function emit() {
  listeners.forEach((fn) => fn());
}

export const achievementStore = {
  subscribe(fn: () => void) {
    listeners.add(fn);
    return () => {
      listeners.delete(fn);
    };
  },
  getSnapshot: () => unlocked,
  getLatest: () => latest,
  /** Unlock by id — no-ops if unknown or already earned. Announces new unlocks. */
  unlock(id: string) {
    const def = ACHIEVEMENTS.find((a) => a.id === id);
    if (!def || unlocked.includes(id)) return;
    unlocked = [...unlocked, id];
    latest = def;
    try {
      localStorage.setItem(KEY, JSON.stringify(unlocked));
    } catch {
      /* private mode */
    }
    petStore.addBond(10);
    petStore.grantTreats(2);
    emit();
  },
};

/** Subscribes to the unlocked set (id array). */
export function useUnlockedAchievements(): string[] {
  return useSyncExternalStore(achievementStore.subscribe, achievementStore.getSnapshot);
}
