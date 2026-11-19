import { describe, expect, it } from "vitest";
import { MANUAL, MANUAL_BY_ID } from "@/content/manual";

describe("field manual content", () => {
  it("has twelve dossiers with unique ids", () => {
    expect(MANUAL).toHaveLength(12);
    expect(new Set(MANUAL.map((e) => e.id)).size).toBe(MANUAL.length);
    expect(MANUAL_BY_ID.size).toBe(MANUAL.length);
  });

  it("gives every dossier real reading material", () => {
    for (const entry of MANUAL) {
      expect(entry.title.length).toBeGreaterThan(3);
      expect(entry.summary.length).toBeGreaterThan(20);
      expect(entry.body.length).toBeGreaterThanOrEqual(2);
      const words = entry.body.join(" ").split(/\s+/).length;
      expect(words).toBeGreaterThan(60);
      expect(entry.note.length).toBeGreaterThan(10);
    }
  });

  it("covers every category at least once", () => {
    const categories = new Set(MANUAL.map((e) => e.category));
    expect(categories).toEqual(new Set(["OPERATIVE", "SECTOR", "THREAT", "PROTOCOL"]));
  });
});
