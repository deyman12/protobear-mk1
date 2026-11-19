import { describe, expect, it } from "vitest";
import { masteryMark, nextMastery, tierFor } from "@/state/mastery";

describe("sim mastery ladder", () => {
  it("requires a completed run before any tier", () => {
    expect(tierFor(0, 999999, "packet-storm")).toBe(0);
  });

  it("clears on the first run regardless of score", () => {
    expect(tierFor(1, 0, "packet-storm")).toBe(1);
  });

  it("needs both runs and a medal for adept", () => {
    // five runs with no bronze medal is not adept
    expect(tierFor(5, 0, "packet-storm")).toBe(1);
    expect(tierFor(5, 1500, "packet-storm")).toBe(2);
  });

  it("needs the silver threshold for elite", () => {
    expect(tierFor(15, 3999, "packet-storm")).toBe(2); // bronze only → adept
    expect(tierFor(15, 4000, "packet-storm")).toBe(3); // silver → elite
    expect(tierFor(14, 9000, "packet-storm")).toBe(2); // runs still short
  });

  it("never regresses a tier for a worse score", () => {
    // tierFor is monotonic in both arguments
    expect(tierFor(20, 9000, "grid-runner")).toBeGreaterThanOrEqual(tierFor(20, 0, "grid-runner"));
    expect(tierFor(30, 9000, "grid-runner")).toBeGreaterThanOrEqual(tierFor(2, 9000, "grid-runner"));
  });

  it("reports the next objective and stops when complete", () => {
    expect(nextMastery(0, 0, "void-sweeper")).toEqual({ tier: "cleared", runsNeeded: 1, scoreNeeded: false });
    expect(nextMastery(1, 0, "void-sweeper")).toEqual({ tier: "adept", runsNeeded: 4, scoreNeeded: true });
    expect(nextMastery(20, 18000, "void-sweeper")).toBeNull();
  });

  it("renders a three-pip mark", () => {
    expect(masteryMark(0)).toBe("▯▯▯");
    expect(masteryMark(2)).toBe("▮▮▯");
    expect(masteryMark(3)).toBe("▮▮▮");
    expect(masteryMark(99)).toBe("▮▮▮");
  });
});
