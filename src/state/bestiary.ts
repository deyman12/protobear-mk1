import { useSyncExternalStore } from "react";
import { achievementStore } from "@/state/achievements";

/**
 * Bestiary discovery — brief §9.5: enemy and boss intel is unlocked by actual
 * gameplay events (first confirmed kill of each signature), persisted, and
 * browsed in the Archive's HOSTILE INDEX.
 */

const KEY = "pbmk1:bestiary";
const XENOLOGIST_AT = 6;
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

let discovered: string[] = read();

function persist() {
  try {
    localStorage.setItem(KEY, JSON.stringify(discovered));
  } catch {
    /* private mode */
  }
}

function emit() {
  listeners.forEach((fn) => fn());
}

export const bestiaryStore = {
  subscribe(fn: () => void) {
    listeners.add(fn);
    return () => {
      listeners.delete(fn);
    };
  },
  getSnapshot: () => discovered,
  /** Records a confirmed kill of this signature — no-op if already cataloged. */
  discover(id: string) {
    if (discovered.includes(id)) return;
    discovered = [...discovered, id];
    persist();
    if (discovered.length >= XENOLOGIST_AT) achievementStore.unlock("xenologist");
    emit();
  },
};

/** Subscribes to the discovered signature ids. */
export function useDiscovered(): string[] {
  return useSyncExternalStore(bestiaryStore.subscribe, bestiaryStore.getSnapshot);
}
