import { useSyncExternalStore } from "react";
import { MANUAL } from "@/content/manual";
import { progressStore } from "@/state/progress";
import { achievementStore } from "@/state/achievements";

/**
 * Field-manual read receipts. Reading is a real action with a real reward
 * (10 XP for the first read of a dossier), and finishing the manual unlocks
 * the ARCHIVIST commendation. Nothing is granted for opening and closing the
 * app without reading.
 */

const KEY = "pbmk1:manual";
const READ_XP = 10;
const validIds = new Set(MANUAL.map((e) => e.id));
const listeners = new Set<() => void>();

function read(): string[] {
  try {
    const raw = localStorage.getItem(KEY);
    const arr = raw ? JSON.parse(raw) : [];
    return Array.isArray(arr)
      ? Array.from(new Set(arr.filter((x): x is string => typeof x === "string" && validIds.has(x))))
      : [];
  } catch {
    return [];
  }
}

let readIds: string[] = read();

function emit() {
  listeners.forEach((fn) => fn());
}

export const manualStore = {
  subscribe(fn: () => void) {
    listeners.add(fn);
    return () => {
      listeners.delete(fn);
    };
  },
  getSnapshot: () => readIds,
  isRead: (id: string) => readIds.includes(id),
  /** Marks a dossier read. Returns true the first time. */
  markRead(id: string): boolean {
    if (!validIds.has(id) || readIds.includes(id)) return false;
    readIds = [...readIds, id];
    try {
      localStorage.setItem(KEY, JSON.stringify(readIds));
    } catch {
      /* private mode */
    }
    progressStore.addXP(READ_XP);
    if (readIds.length === validIds.size) achievementStore.unlock("archivist");
    emit();
    return true;
  },
};

export function useReadDossiers(): string[] {
  return useSyncExternalStore(manualStore.subscribe, manualStore.getSnapshot);
}

export { READ_XP };
