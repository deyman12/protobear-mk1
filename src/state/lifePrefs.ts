import { useSyncExternalStore } from "react";

/**
 * Life-pass preferences — persisted, shared by the SETTINGS app and the
 * imperative life controller (which reads the getter, never the hook).
 */

const KEY = "pbmk1:tracking";
const listeners = new Set<() => void>();

function read(): boolean {
  try {
    return localStorage.getItem(KEY) !== "0";
  } catch {
    return true;
  }
}

let enabled = read();

export const lifePrefs = {
  subscribe(fn: () => void) {
    listeners.add(fn);
    return () => {
      listeners.delete(fn);
    };
  },
  getSnapshot: () => enabled,
  get: () => enabled,
  set(v: boolean) {
    enabled = v;
    try {
      localStorage.setItem(KEY, v ? "1" : "0");
    } catch {
      /* private mode */
    }
    listeners.forEach((fn) => fn());
  },
};

export function useTrackingPref(): boolean {
  return useSyncExternalStore(lifePrefs.subscribe, lifePrefs.getSnapshot);
}
