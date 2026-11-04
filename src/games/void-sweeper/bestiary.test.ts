import { describe, expect, it } from "vitest";
import { BESTIARY, BOSSES, pickEnemyType, poolFor } from "./bestiary";

describe("bestiary spawn pool", () => {
  it("wave 1 pools only the intro types", () => {
    const pool = poolFor(1);
    expect(pool.map((t) => t.id).sort()).toEqual(["diver", "drone"]);
  });

  it("unlocks progressively and completes the roster by wave 6", () => {
    expect(poolFor(4).length).toBeLessThan(poolFor(5).length);
    expect(poolFor(5).length).toBeLessThan(poolFor(6).length);
    expect(poolFor(6)).toHaveLength(BESTIARY.length);
  });

  it("every pick is a member of the wave's pool", () => {
    for (let wave = 1; wave <= 12; wave++) {
      const ids = poolFor(wave).map((t) => t.id);
      for (let i = 0; i < 50; i++) {
        expect(ids).toContain(pickEnemyType(wave).id);
      }
    }
  });

  it("has sane spawn data (positive hp/score, weights sum above zero)", () => {
    for (const t of BESTIARY) {
      expect(t.hp).toBeGreaterThan(0);
      expect(t.score).toBeGreaterThan(0);
      expect(t.weight).toBeGreaterThan(0);
      expect(t.r).toBeGreaterThan(0);
    }
  });

  it("bosses scale with the cycle", () => {
    for (const b of BOSSES) {
      expect(b.hp(2)).toBeGreaterThan(b.hp(1));
      expect(b.hp(3)).toBeGreaterThan(b.hp(2));
    }
  });
});
