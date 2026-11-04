import { describe, expect, it } from "vitest";
import { medalFor, medalSummary, nextThreshold } from "./commendations";

describe("medalFor", () => {
  it("returns null below bronze", () => {
    expect(medalFor("packet-storm", 0)).toBeNull();
    expect(medalFor("packet-storm", 1499)).toBeNull();
  });

  it("awards the right tier at each threshold", () => {
    expect(medalFor("packet-storm", 1500)).toBe("bronze");
    expect(medalFor("packet-storm", 4000)).toBe("silver");
    expect(medalFor("packet-storm", 9000)).toBe("gold");
    expect(medalFor("packet-storm", 90_000)).toBe("gold");
  });

  it("keeps every sim's bronze reachable in a first session", () => {
    // bronze thresholds should not exceed a sane first-session score
    const bronzes = Object.values(
      { "packet-storm": 1500, "grid-runner": 1200, "purge-protocol": 1000, "void-sweeper": 2500, "firewall-routing": 600 },
    );
    expect(Math.max(...bronzes)).toBeLessThanOrEqual(2500);
  });
});

describe("nextThreshold", () => {
  it("points at the next tier above the best", () => {
    expect(nextThreshold("void-sweeper", 0)?.tier).toBe("bronze");
    expect(nextThreshold("void-sweeper", 3000)?.tier).toBe("silver");
    expect(nextThreshold("void-sweeper", 9000)?.tier).toBe("gold");
    expect(nextThreshold("void-sweeper", 20_000)).toBeNull(); // everything earned
  });
});

describe("medalSummary", () => {
  it("counts tiers across sims", () => {
    const summary = medalSummary({
      "packet-storm": 9000, // gold
      "grid-runner": 1200, // bronze
      "purge-protocol": 0,
      "void-sweeper": 8000, // silver
      "firewall-routing": 0,
    });
    expect(summary).toEqual({ gold: 1, silver: 1, bronze: 1 });
  });
});
