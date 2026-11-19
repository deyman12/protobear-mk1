import { useSyncExternalStore } from "react";

/**
 * PROTOBEAR OS window manager — the desktop shell's state (brief §4):
 * which apps are open, z-order/focus, minimize/restore, positions.
 * Session-scoped (a desktop layout persisting across visits is noise).
 */

export type AppId = "mission" | "intel" | "profile" | "arcade" | "archive" | "manual" | "terminal" | "uplink" | "settings";

export interface WinState {
  id: AppId;
  z: number;
  min: boolean;
  max: boolean;
  x: number;
  y: number;
  w: number;
  h: number;
}

interface OSState {
  wins: WinState[];
  focused: AppId | null;
}

const listeners = new Set<() => void>();
let state: OSState = { wins: [], focused: null };
let zTop = 10;

function emit() {
  listeners.forEach((fn) => fn());
}

function set(next: Partial<OSState>) {
  state = { ...state, ...next };
  emit();
}

export const DEFAULT_SIZE: Record<AppId, { w: number; h: number }> = {
  mission: { w: 800, h: 620 },
  intel: { w: 720, h: 560 },
  profile: { w: 760, h: 580 },
  arcade: { w: 940, h: 660 },
  archive: { w: 900, h: 640 },
  manual: { w: 860, h: 640 },
  terminal: { w: 560, h: 420 },
  uplink: { w: 640, h: 480 },
  settings: { w: 520, h: 480 },
};

export const osStore = {
  subscribe(fn: () => void) {
    listeners.add(fn);
    return () => {
      listeners.delete(fn);
    };
  },
  getSnapshot: () => state,
  /** Opens (or focuses/restores) an app window, stagger-cascading new ones. */
  open(id: AppId) {
    const existing = state.wins.find((w) => w.id === id);
    if (existing) {
      zTop += 1;
      set({
        wins: state.wins.map((w) =>
          w.id === id ? { ...w, z: zTop, min: false } : w,
        ),
        focused: id,
      });
      return;
    }
    const n = state.wins.length;
    const vw = typeof window === "undefined" ? 1280 : window.innerWidth;
    const vh = typeof window === "undefined" ? 800 : window.innerHeight;
    const size = DEFAULT_SIZE[id];
    const w = Math.min(size.w, vw - 24);
    const h = Math.min(size.h, vh - 110);
    zTop += 1;
    set({
      wins: [
        ...state.wins,
        {
          id,
          z: zTop,
          min: false,
          max: vw < 820,
          w,
          h,
          x: Math.max(12, Math.min(90 + n * 34, vw - w - 12)),
          y: Math.max(12, Math.min(70 + n * 26, vh - h - 70)),
        },
      ],
      focused: id,
    });
  },
  close(id: AppId) {
    const wins = state.wins.filter((w) => w.id !== id);
    set({
      wins,
      focused: state.focused === id ? (wins.length ? wins[wins.length - 1].id : null) : state.focused,
    });
  },
  focus(id: AppId) {
    if (state.focused === id && !state.wins.find((w) => w.id === id)?.min) return;
    zTop += 1;
    set({
      wins: state.wins.map((w) => (w.id === id ? { ...w, z: zTop, min: false } : w)),
      focused: id,
    });
  },
  toggleMin(id: AppId) {
    zTop += 1;
    set({
      wins: state.wins.map((w) =>
        w.id === id ? { ...w, min: !w.min, z: w.min ? zTop : w.z } : w,
      ),
      focused: state.wins.find((w) => w.id === id)?.min ? id : state.focused,
    });
  },
  toggleMax(id: AppId) {
    set({
      wins: state.wins.map((w) => (w.id === id ? { ...w, max: !w.max } : w)),
    });
  },
  setPos(id: AppId, x: number, y: number) {
    set({
      wins: state.wins.map((w) => (w.id === id ? { ...w, x, y } : w)),
    });
  },
};

/** Subscribes to the OS desktop state. */
export function useOS(): OSState {
  return useSyncExternalStore(osStore.subscribe, osStore.getSnapshot);
}
