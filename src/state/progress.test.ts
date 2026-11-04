import { describe, expect, it } from "vitest";
import { clearanceFor, clearanceProgress, progressStore } from "./progress";

describe("clearanceFor", () => {
  it("starts at level 1 with zero XP", () => {
    expect(clearanceFor(0)).toBe(1);
  });

  it("steps at the published thresholds", () => {
    expect(clearanceFor(149)).toBe(1);
    expect(clearanceFor(150)).toBe(2);
    expect(clearanceFor(399)).toBe(2);
    expect(clearanceFor(400)).toBe(3);
    expect(clearanceFor(8999)).toBe(9);
    expect(clearanceFor(9000)).toBe(10);
  });

  it("caps at the top level", () => {
    expect(clearanceFor(999_999)).toBe(10);
  });
});

describe("clearanceProgress", () => {
  it("reports floor/ceil brackets around the current XP", () => {
    const p = clearanceProgress(200);
    expect(p.level).toBe(2);
    expect(p.floor).toBe(150);
    expect(p.ceil).toBe(400);
  });
});

describe("progressStore.scoreXP — anti-farm rules (brief §9.2)", () => {
  it("awards 1 XP per 10 score, rounded up", () => {
    progressStore.addXP(-0); // no-op guard
    const xpBefore = progressStore.getSnapshot().xp;
    const gained = progressStore.scoreXP("packet-storm", 1000);
    expect(gained).toBe(100);
    expect(progressStore.getSnapshot().xp).toBe(xpBefore + 100);
  });

  it("ignores scores at or below the session best", () => {
    const xpBefore = progressStore.getSnapshot().xp;
    expect(progressStore.scoreXP("packet-storm", 1000)).toBe(0); // equal
    expect(progressStore.scoreXP("packet-storm", 500)).toBe(0); // lower
    expect(progressStore.getSnapshot().xp).toBe(xpBefore);
  });

  it("only pays the delta when the best improves", () => {
    const xpBefore = progressStore.getSnapshot().xp;
    const gained = progressStore.scoreXP("packet-storm", 1500);
    expect(gained).toBe(50); // delta 500 → 50 XP, not the full 150
    expect(progressStore.getSnapshot().xp).toBe(xpBefore + 50);
  });

  it("caps a single improvement at 300 XP", () => {
    const gained = progressStore.scoreXP("packet-storm", 1500 + 10_000);
    expect(gained).toBe(300);
  });

  it("rejects non-positive scores", () => {
    expect(progressStore.scoreXP("grid-runner", 0)).toBe(0);
    expect(progressStore.scoreXP("grid-runner", -5)).toBe(0);
  });
});

describe("progressStore.completeMission — once per mission id", () => {
  it("grants XP exactly once per id", () => {
    const first = progressStore.completeMission("test-mission-x", 25);
    const second = progressStore.completeMission("test-mission-x", 25);
    expect([first, second]).toEqual([true, false]);
    const idx = progressStore.getSnapshot().missions.indexOf("test-mission-x");
    expect(idx).toBeGreaterThanOrEqual(0);
  });
});
