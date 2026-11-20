import { useSyncExternalStore } from "react";
import { GAMES, type GameId } from "@/content/games";
import { utcWeekKey, weekDates } from "@/lib/week";

/**
 * WEEKLY CONTRACT — the retention loop above the daily directive.
 *
 * The daily directive is one clear per UTC day; mastery is one ladder per sim.
 * Neither gives a visitor a reason to open more than one thing. The contract
 * asks for three real behaviours inside one ISO week — show up on three days,
 * fly three different sims, and finish ten runs — and pays once, when the third
 * clause lands. Progress is derived from actions the arcade already performs,
 * so there is no new telemetry and nothing decays: an unfinished week is simply
 * replaced by the next one.
 */

const KEY = "pbmk1:contract";
const listeners = new Set<() => void>();
const SIM_IDS = new Set<string>(GAMES.map((g) => g.id));

export const CONTRACT = {
  directives: 3,
  sims: 3,
  runs: 10,
  xp: 300,
  treats: 8,
  bond: 60,
} as const;

export interface ContractState {
  week: string;
  days: string[]; // UTC date keys where the daily directive was cleared
  sims: string[]; // distinct sims flown this week
  runs: number;
  paid: boolean;
}

export interface ContractProgress {
  week: string;
  days: string[];
  directives: number;
  sims: number;
  runs: number;
  complete: boolean;
  paid: boolean;
}

function blank(week: string): ContractState {
  return { week, days: [], sims: [], runs: 0, paid: false };
}

function valid(raw: unknown, week: string): ContractState {
  if (!raw || typeof raw !== "object") return blank(week);
  const p = raw as Partial<ContractState>;
  if (p.week !== week) return blank(week);
  const inWeek = new Set(weekDates(week));
  return {
    week,
    days: Array.isArray(p.days)
      ? [...new Set(p.days.filter((d): d is string => typeof d === "string" && inWeek.has(d)))]
      : [],
    sims: Array.isArray(p.sims)
      ? [...new Set(p.sims.filter((s): s is string => typeof s === "string" && SIM_IDS.has(s)))]
      : [],
    runs:
      typeof p.runs === "number" && Number.isFinite(p.runs) && p.runs > 0
        ? Math.min(9999, Math.floor(p.runs))
        : 0,
    paid: p.paid === true,
  };
}

function read(): ContractState {
  const week = utcWeekKey();
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? valid(JSON.parse(raw), week) : blank(week);
  } catch {
    return blank(week);
  }
}

let state: ContractState = read();

function persist() {
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    /* private mode */
  }
}

/** Rolls the contract over when the ISO week changes under a long-lived tab. */
function settle() {
  const week = utcWeekKey();
  if (state.week !== week) {
    state = blank(week);
    persist();
  }
}

function commit(next: ContractState) {
  state = next;
  persist();
  listeners.forEach((fn) => fn());
}

export function contractProgress(s: ContractState, week = utcWeekKey()): ContractProgress {
  const current = s.week === week;
  const directives = current ? s.days.length : 0;
  const sims = current ? s.sims.length : 0;
  const runs = current ? s.runs : 0;
  return {
    week,
    days: current ? s.days : [],
    directives,
    sims,
    runs,
    complete: directives >= CONTRACT.directives && sims >= CONTRACT.sims && runs >= CONTRACT.runs,
    paid: current ? s.paid : false,
  };
}

export const contractStore = {
  subscribe(fn: () => void) {
    listeners.add(fn);
    return () => {
      listeners.delete(fn);
    };
  },
  getSnapshot: () => state,
  /** Records a completed daily directive — distinct days only, this week only. */
  noteDirective(dateKey: string) {
    settle();
    if (!weekDates(state.week).includes(dateKey)) return;
    if (state.days.includes(dateKey)) return;
    commit({ ...state, days: [...state.days, dateKey] });
  },
  /** Records a completed run for a sim (any score). */
  noteRun(sim: GameId) {
    settle();
    const sims = state.sims.includes(sim) ? state.sims : [...state.sims, sim];
    commit({ ...state, sims, runs: Math.min(9999, state.runs + 1) });
  },
  /**
   * Pays the contract once per week. Returns the reward to grant, or null when
   * the clauses are unmet or it has already been paid.
   */
  claim(): { xp: number; treats: number; bond: number } | null {
    settle();
    const p = contractProgress(state);
    if (!p.complete || state.paid) return null;
    commit({ ...state, paid: true });
    return { xp: CONTRACT.xp, treats: CONTRACT.treats, bond: CONTRACT.bond };
  },
};

/** Subscribes to the current week's contract state. */
export function useContract(): ContractState {
  return useSyncExternalStore(contractStore.subscribe, contractStore.getSnapshot);
}

/** Resets the in-module cache — test-only. */
export function __resetContractForTests() {
  state = blank(utcWeekKey());
}
