import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { utcWeekKey, weekDates } from "@/lib/week";

/**
 * Weekly contract — the three clauses must be countable, the payout must be
 * once per week, and a stale or corrupt blob must never block the next week.
 */

class MemoryStorage {
  private map = new Map<string, string>();
  get length() {
    return this.map.size;
  }
  clear() {
    this.map.clear();
  }
  getItem(key: string) {
    return this.map.get(key) ?? null;
  }
  key(index: number) {
    return Array.from(this.map.keys())[index] ?? null;
  }
  removeItem(key: string) {
    this.map.delete(key);
  }
  setItem(key: string, value: string) {
    this.map.set(key, String(value));
  }
}

let mem: MemoryStorage;

beforeEach(() => {
  mem = new MemoryStorage();
  vi.stubGlobal("localStorage", mem);
  vi.stubGlobal("window", {
    addEventListener: () => undefined,
    removeEventListener: () => undefined,
    dispatchEvent: vi.fn(),
  });
  vi.resetModules();
});

afterEach(() => {
  vi.unstubAllGlobals();
});

const DAYS = () => weekDates(utcWeekKey());

async function load() {
  const mod = await import("./contract");
  return mod;
}

describe("weekly contract progress", () => {
  it("counts distinct directive days only, and only inside the week", async () => {
    const { contractStore, contractProgress } = await load();
    const [mon, tue, wed] = DAYS();

    contractStore.noteDirective(mon);
    contractStore.noteDirective(mon); // idempotent
    contractStore.noteDirective("1999-01-01"); // other week
    contractStore.noteDirective(tue);
    contractStore.noteDirective(wed);

    const p = contractProgress(contractStore.getSnapshot());
    expect(p.directives).toBe(3);
    expect(p.days).toEqual([mon, tue, wed]);
  });

  it("needs three sims and ten runs, not eleven runs of one sim", async () => {
    const { contractStore, contractProgress } = await load();
    const [mon, tue, wed] = DAYS();
    contractStore.noteDirective(mon);
    contractStore.noteDirective(tue);
    contractStore.noteDirective(wed);
    for (let i = 0; i < 10; i++) contractStore.noteRun("packet-storm");

    let p = contractProgress(contractStore.getSnapshot());
    expect(p.runs).toBe(10);
    expect(p.sims).toBe(1);
    expect(p.complete).toBe(false);

    contractStore.noteRun("grid-runner");
    contractStore.noteRun("void-sweeper");
    p = contractProgress(contractStore.getSnapshot());
    expect(p.sims).toBe(3);
    expect(p.complete).toBe(true);
  });

  it("pays exactly once per week", async () => {
    const { contractStore } = await load();
    const [mon, tue, wed] = DAYS();
    for (const d of [mon, tue, wed]) contractStore.noteDirective(d);
    for (const sim of ["packet-storm", "grid-runner", "void-sweeper"] as const) {
      contractStore.noteRun(sim);
    }
    contractStore.noteRun("packet-storm");
    for (let i = 0; i < 7; i++) contractStore.noteRun("grid-runner");

    const first = contractStore.claim();
    expect(first).toEqual({ xp: 300, treats: 8, bond: 60 });
    expect(contractStore.claim()).toBeNull();
    expect(contractStore.getSnapshot().paid).toBe(true);
    expect(JSON.parse(mem.getItem("pbmk1:contract") ?? "{}").paid).toBe(true);
  });

  it("refuses a claim before the clauses land", async () => {
    const { contractStore } = await load();
    contractStore.noteRun("packet-storm");
    contractStore.noteRun("packet-storm");
    expect(contractStore.claim()).toBeNull();
  });
});

describe("weekly contract storage", () => {
  it("drops a previous week instead of carrying it forward", async () => {
    mem.setItem(
      "pbmk1:contract",
      JSON.stringify({
        week: "1999-W01",
        days: ["1999-01-04", "1999-01-05", "1999-01-06"],
        sims: ["packet-storm", "grid-runner", "void-sweeper"],
        runs: 40,
        paid: true,
      }),
    );
    const { contractStore, contractProgress } = await load();
    const p = contractProgress(contractStore.getSnapshot());
    expect(p).toMatchObject({ directives: 0, sims: 0, runs: 0, complete: false, paid: false });
    expect(p.week).toBe(utcWeekKey());
  });

  it("degrades a corrupt blob to an empty week", async () => {
    mem.setItem("pbmk1:contract", "{not json");
    const { contractStore, contractProgress } = await load();
    expect(contractProgress(contractStore.getSnapshot())).toEqual({
      week: utcWeekKey(),
      days: [],
      directives: 0,
      sims: 0,
      runs: 0,
      complete: false,
      paid: false,
    });
  });
});
