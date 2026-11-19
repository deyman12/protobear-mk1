import { useSyncExternalStore } from "react";

/**
 * Interface preferences that are not audio — persisted per browser.
 * Currently: whether the custom operative cursor replaces the native one.
 * Keeping the native cursor available is an accessibility requirement: a
 * decorative crosshair must never be the only way to see a pointer.
 */

export type CursorMode = "operative" | "system";

const KEY = "pbmk1:cursor";
const listeners = new Set<() => void>();

function read(): CursorMode {
  try {
    return localStorage.getItem(KEY) === "system" ? "system" : "operative";
  } catch {
    return "operative";
  }
}

let mode: CursorMode = read();

export const uiPrefs = {
  subscribe(fn: () => void) {
    listeners.add(fn);
    return () => {
      listeners.delete(fn);
    };
  },
  getSnapshot: () => mode,
  get: () => mode,
  set(next: CursorMode) {
    mode = next;
    try {
      localStorage.setItem(KEY, next);
    } catch {
      /* private mode */
    }
    listeners.forEach((fn) => fn());
  },
};

export function useCursorMode(): CursorMode {
  return useSyncExternalStore(uiPrefs.subscribe, uiPrefs.getSnapshot);
}
