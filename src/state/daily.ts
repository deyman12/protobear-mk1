import { useSyncExternalStore } from "react";
import { utcDateKey } from "@/lib/daily";

/**
 * Daily directive completion — one grant per UTC date (brief §9.4: no
 * re-farming the daily reward). Only the completion flag persists; the
 * challenge itself is derived from the date.
 */

const KEY = "pbmk1:daily";
const listeners = new Set<() => void>();

interface DailyState {
  date: string;
  done: boolean;
}

function read(): DailyState {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<DailyState>;
      if (typeof parsed.date === "string" && typeof parsed.done === "boolean") {
        return { date: parsed.date, done: parsed.done };
      }
    }
  } catch {
    /* private mode */
  }
  return { date: utcDateKey(), done: false };
}

let state: DailyState = read();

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

export const dailyStore = {
  subscribe(fn: () => void) {
    listeners.add(fn);
    return () => {
      listeners.delete(fn);
    };
  },
  getSnapshot: () => state,
  /** True when today's directive is already cleared. */
  isDone(dateKey: string = utcDateKey()): boolean {
    return state.date === dateKey && state.done;
  },
  /** Marks today cleared — idempotent per date. Returns true when first. */
  complete(dateKey: string = utcDateKey()): boolean {
    if (this.isDone(dateKey)) return false;
    state = { date: dateKey, done: true };
    persist();
    emit();
    return true;
  },
};

/** Subscribes to the daily completion state. */
export function useDaily(): DailyState {
  return useSyncExternalStore(dailyStore.subscribe, dailyStore.getSnapshot);
}
