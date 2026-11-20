import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { MANUAL } from "@/content/manual";

/**
 * Storage-hardening tests (audit TEST-003).
 *
 * Every store reads localStorage at module load inside a try/catch, which is
 * easy to get subtly wrong: a corrupt string, a wrong-typed field or an
 * unknown id must degrade to defaults instead of throwing at boot. These tests
 * seed deliberately hostile values, reset the module registry and import the
 * store fresh, which is the only way to exercise that first read.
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

describe("progress persistence", () => {
  it("falls back to zero XP when the stored value is not JSON", async () => {
    mem.setItem("pbmk1:progress", "{not json");
    const { progressStore } = await import("./progress");
    expect(progressStore.getSnapshot()).toEqual({ xp: 0, missions: [] });

    progressStore.addXP(25);
    expect(JSON.parse(mem.getItem("pbmk1:progress") ?? "{}")).toEqual({
      xp: 25,
      missions: [],
    });
  });

  it("drops wrong-typed fields instead of trusting the blob", async () => {
    mem.setItem("pbmk1:progress", JSON.stringify({ xp: "lots", missions: [7, "m1", null, {}] }));
    const { progressStore } = await import("./progress");
    expect(progressStore.getSnapshot()).toEqual({ xp: 0, missions: ["m1"] });
  });

  it("keeps mission grants once per id across a reload", async () => {
    const first = await import("./progress");
    expect(first.progressStore.completeMission("m-reload", 40)).toBe(true);
    vi.resetModules();
    const second = await import("./progress");
    expect(second.progressStore.getSnapshot().missions).toContain("m-reload");
    expect(second.progressStore.completeMission("m-reload", 40)).toBe(false);
  });
});

describe("mastery persistence", () => {
  it("ignores records with negative, non-numeric or unknown tiers", async () => {
    mem.setItem(
      "pbmk1:mastery",
      JSON.stringify({
        "packet-storm": { runs: 3, tier: 2 },
        "grid-runner": { runs: -1, tier: 1 },
        "void-sweeper": { runs: "9", tier: 1 },
        "purge-protocol": { runs: 7, tier: 9 },
        "firewall-routing": null,
      }),
    );
    const { masteryStore } = await import("./mastery");
    const snapshot = masteryStore.getSnapshot();
    expect(Object.keys(snapshot).sort()).toEqual(["packet-storm", "purge-protocol"]);
    expect(masteryStore.get("packet-storm")).toEqual({ runs: 3, tier: 2 });
    expect(masteryStore.get("purge-protocol")).toEqual({ runs: 7, tier: 0 });
    expect(masteryStore.get("grid-runner")).toEqual({ runs: 0, tier: 0 });
  });

  it("pays each tier once, requires both runs and a medal, and persists", async () => {
    const { masteryStore } = await import("./mastery");
    expect(masteryStore.recordRun("packet-storm", 0)).toEqual({
      tierUp: "cleared",
      xp: 60,
      tier: 1,
    });

    for (let i = 0; i < 4; i++) masteryStore.recordRun("packet-storm", 0);
    expect(masteryStore.recordRun("packet-storm", 1500)).toEqual({
      tierUp: "adept",
      xp: 150,
      tier: 2,
    });

    for (let i = 0; i < 9; i++) masteryStore.recordRun("packet-storm", 1500);
    expect(masteryStore.get("packet-storm").tier).toBe(2); // bronze is not elite
    expect(masteryStore.recordRun("packet-storm", 4000)).toEqual({
      tierUp: "elite",
      xp: 400,
      tier: 3,
    });

    expect(masteryStore.recordRun("packet-storm", 4000)).toEqual({
      tierUp: null,
      xp: 0,
      tier: 3,
    });
    expect(JSON.parse(mem.getItem("pbmk1:mastery") ?? "{}")["packet-storm"]).toEqual({
      runs: 17,
      tier: 3,
    });
  });
});

describe("daily directive", () => {
  it("grants once per date and reopens on the next date", async () => {
    const { dailyStore } = await import("./daily");
    expect(dailyStore.complete("2026-11-20")).toBe(true);
    expect(dailyStore.complete("2026-11-20")).toBe(false);
    expect(dailyStore.isDone("2026-11-20")).toBe(true);
    expect(dailyStore.isDone("2026-11-21")).toBe(false);
    expect(dailyStore.complete("2026-11-21")).toBe(true);
    expect(JSON.parse(mem.getItem("pbmk1:daily") ?? "{}")).toEqual({
      date: "2026-11-21",
      done: true,
    });
  });

  it("recovers from a truncated record", async () => {
    mem.setItem("pbmk1:daily", '{"date":42,"done":"yes"}');
    const { dailyStore } = await import("./daily");
    expect(dailyStore.getSnapshot().done).toBe(false);
  });
});

describe("field manual receipts", () => {
  it("rejects unknown ids, dedupes and pays XP only for a first read", async () => {
    const { manualStore } = await import("./manual");
    const { progressStore } = await import("./progress");

    const before = progressStore.getSnapshot().xp;
    expect(manualStore.markRead("not-a-dossier")).toBe(false);
    expect(manualStore.markRead(MANUAL[0].id)).toBe(true);
    expect(manualStore.markRead(MANUAL[0].id)).toBe(false);
    expect(progressStore.getSnapshot().xp).toBe(before + 10);
  });

  it("drops unknown ids that were persisted by an older build", async () => {
    mem.setItem("pbmk1:manual", JSON.stringify(["ghost-dossier", MANUAL[0].id, MANUAL[0].id]));
    const { manualStore } = await import("./manual");
    expect(manualStore.getSnapshot()).toEqual([MANUAL[0].id]);
  });

  it("unlocks ARCHIVIST only when the whole set is read", async () => {
    const { manualStore } = await import("./manual");
    const { achievementStore } = await import("./achievements");

    for (const entry of MANUAL.slice(0, -1)) manualStore.markRead(entry.id);
    expect(achievementStore.getSnapshot()).not.toContain("archivist");

    manualStore.markRead(MANUAL[MANUAL.length - 1].id);
    expect(achievementStore.getSnapshot()).toContain("archivist");
  });
});

describe("achievements", () => {
  it("ignores a corrupt list and unknown ids", async () => {
    mem.setItem("pbmk1:achievements", "not-json");
    const { achievementStore } = await import("./achievements");
    expect(achievementStore.getSnapshot()).toEqual([]);

    achievementStore.unlock("made-up-achievement");
    expect(achievementStore.getSnapshot()).toEqual([]);
  });

  it("unlocks once and exposes the latest for the toast", async () => {
    mem.setItem("pbmk1:achievements", JSON.stringify(["operative-online", 12]));
    const { achievementStore } = await import("./achievements");
    expect(achievementStore.getSnapshot()).toEqual(["operative-online"]);

    achievementStore.unlock("operative-online");
    expect(achievementStore.getSnapshot()).toEqual(["operative-online"]);
    expect(achievementStore.getLatest()).toBeNull();

    achievementStore.unlock("sim-operator");
    expect(achievementStore.getSnapshot()).toEqual(["operative-online", "sim-operator"]);
    expect(achievementStore.getLatest()?.id).toBe("sim-operator");
  });
});

describe("bestiary", () => {
  it("catalogs each signature once and unlocks XENOLOGIST at six", async () => {
    const { bestiaryStore } = await import("./bestiary");
    const { achievementStore } = await import("./achievements");

    for (const id of ["a", "b", "c", "d", "e"]) bestiaryStore.discover(id);
    bestiaryStore.discover("a");
    expect(bestiaryStore.getSnapshot()).toHaveLength(5);
    expect(achievementStore.getSnapshot()).not.toContain("xenologist");

    bestiaryStore.discover("f");
    expect(bestiaryStore.getSnapshot()).toHaveLength(6);
    expect(achievementStore.getSnapshot()).toContain("xenologist");
  });
});

describe("companion economy", () => {
  it("refuses to feed without a treat and spends exactly one", async () => {
    const { petStore } = await import("./pet");
    expect(petStore.feed()).toBe(false);

    petStore.grantTreats(2);
    expect(petStore.feed()).toBe(true);
    expect(petStore.getSnapshot()).toMatchObject({ treats: 1, fed: 1, bond: 6 });
  });

  it("caps greetings at three per UTC day", async () => {
    const { petStore } = await import("./pet");
    expect([petStore.greet(), petStore.greet(), petStore.greet()]).toEqual([true, true, true]);
    expect(petStore.greet()).toBe(false);
    expect(petStore.greetsLeft()).toBe(0);
  });
});

describe("interface preferences", () => {
  it("falls back to the operative cursor for unknown values", async () => {
    mem.setItem("pbmk1:cursor", "banana");
    const { uiPrefs } = await import("./uiPrefs");
    expect(uiPrefs.get()).toBe("operative");

    uiPrefs.set("system");
    expect(uiPrefs.get()).toBe("system");
    expect(mem.getItem("pbmk1:cursor")).toBe("system");
  });
});

describe("arcade high scores", () => {
  it("treats a corrupt record as zero", async () => {
    mem.setItem("pbmk1:hs:packet-storm", "abc");
    const { getHighScore } = await import("@/games/engine");
    expect(getHighScore("packet-storm")).toBe(0);
  });

  it("stores a rounded best and announces only improvements", async () => {
    const { getHighScore, submitScore } = await import("@/games/engine");
    expect(submitScore("packet-storm", 1200.4)).toBe(true);
    expect(getHighScore("packet-storm")).toBe(1200);
    expect(submitScore("packet-storm", 900)).toBe(false);
    expect(submitScore("packet-storm", Number.NaN)).toBe(false);
    expect(window.dispatchEvent).toHaveBeenCalledTimes(1);
  });
});
