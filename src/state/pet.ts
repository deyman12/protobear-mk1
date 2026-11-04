import { useSyncExternalStore } from "react";
import { utcDateKey } from "@/lib/daily";

/**
 * Companion bond system — brief §8.9: the pixel mascot becomes a companion
 * without manipulative retention (§9.7): bond grows from REAL actions
 * (playing sims, clearing missions, the daily directive, achievements,
 * greeting him), treats are EARNED from gameplay — never time-gated, and
 * nothing decays when you leave.
 *
 * Bond levels unlock cosmetic gear the mascot actually wears.
 */

const KEY = "pbmk1:pet";
const GREET_CAP = 3; // per UTC day — greeting spam pays nothing beyond that
const listeners = new Set<() => void>();

export interface PetState {
  bond: number;
  treats: number;
  fed: number;
  greetDate: string;
  greets: number;
}

function read(): PetState {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const p = JSON.parse(raw) as Partial<PetState>;
      return {
        bond: typeof p.bond === "number" ? p.bond : 0,
        treats: typeof p.treats === "number" ? p.treats : 0,
        fed: typeof p.fed === "number" ? p.fed : 0,
        greetDate: typeof p.greetDate === "string" ? p.greetDate : "",
        greets: typeof p.greets === "number" ? p.greets : 0,
      };
    }
  } catch {
    /* private mode */
  }
  return { bond: 0, treats: 0, fed: 0, greetDate: "", greets: 0 };
}

let state: PetState = read();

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

function set(patch: Partial<PetState>) {
  state = { ...state, ...patch };
  persist();
  emit();
}

/** Bond levels — early ones come fast so the first accessory lands quickly. */
const BOND_LEVELS = [0, 40, 120, 260, 480, 800];

export function bondLevel(bond: number): number {
  let lvl = 1;
  for (let i = 0; i < BOND_LEVELS.length; i++) if (bond >= BOND_LEVELS[i]) lvl = i + 1;
  return lvl;
}

export function bondProgress(bond: number): { level: number; floor: number; ceil: number } {
  const level = bondLevel(bond);
  const floor = BOND_LEVELS[level - 1] ?? 0;
  const ceil = BOND_LEVELS[level] ?? floor + 400;
  return { level, floor, ceil };
}

export interface Accessory {
  level: number;
  id: string;
  name: string;
}

/** Cosmetic gear unlocked by bond level — drawn onto the mascot sprite. */
export const ACCESSORIES: Accessory[] = [
  { level: 2, id: "bandana", name: "AMBER BANDANA" },
  { level: 3, id: "headset", name: "GRID HEADSET" },
  { level: 4, id: "scarf", name: "EMBER SCARF" },
  { level: 5, id: "tag", name: "GOLD SERVICE TAG" },
  { level: 6, id: "visor", name: "MK2 PROTO-VISOR" },
];

export function accessoriesFor(bond: number): Accessory[] {
  const lvl = bondLevel(bond);
  return ACCESSORIES.filter((a) => a.level <= lvl);
}

export const petStore = {
  subscribe(fn: () => void) {
    listeners.add(fn);
    return () => {
      listeners.delete(fn);
    };
  },
  getSnapshot: () => state,
  /** Bond from real actions — never decays, never time-gated. */
  addBond(n: number) {
    if (n <= 0) return;
    const before = bondLevel(state.bond);
    set({ bond: state.bond + Math.round(n) });
    const after = bondLevel(state.bond);
    if (after > before) {
      // level-up: the mascot celebrates
      window.dispatchEvent(new CustomEvent("pbmk1:pet-levelup", { detail: after }));
    }
  },
  /** Treats granted by gameplay (runs, missions, bosses, achievements). */
  grantTreats(n: number) {
    if (n <= 0) return;
    set({ treats: state.treats + Math.round(n) });
  },
  /** Feeding a treat: +6 bond, one treat spent. Returns false when broke. */
  feed(): boolean {
    if (state.treats <= 0) return false;
    set({ treats: state.treats - 1, fed: state.fed + 1 });
    this.addBond(6);
    return true;
  },
  /** Greeting the mascot: +2 bond, capped 3× per UTC day (anti-spam). */
  greet(): boolean {
    const today = utcDateKey();
    const greets = state.greetDate === today ? state.greets : 0;
    if (greets >= GREET_CAP) return false;
    set({ greetDate: today, greets: greets + 1 });
    this.addBond(2);
    return true;
  },
  greetsLeft(): number {
    const today = utcDateKey();
    return state.greetDate === today ? Math.max(0, GREET_CAP - state.greets) : GREET_CAP;
  },
};

/** Subscribes to the companion state. */
export function usePet(): PetState {
  return useSyncExternalStore(petStore.subscribe, petStore.getSnapshot);
}
