import { describe, expect, it } from "vitest";
import { utcWeekKey, weekDates, WEEKDAY_GLYPHS } from "./week";

const at = (iso: string) => new Date(`${iso}T12:00:00Z`);

describe("utcWeekKey", () => {
  it("runs Monday to Sunday", () => {
    expect(utcWeekKey(at("2026-11-16"))).toBe("2026-W47"); // Monday
    expect(utcWeekKey(at("2026-11-20"))).toBe("2026-W47"); // Friday
    expect(utcWeekKey(at("2026-11-22"))).toBe("2026-W47"); // Sunday
    expect(utcWeekKey(at("2026-11-23"))).toBe("2026-W48"); // next Monday
  });

  it("assigns the New Year week to the year that owns its Thursday", () => {
    // 2026-01-01 is a Thursday, so the week starts in 2025.
    expect(utcWeekKey(at("2025-12-29"))).toBe("2026-W01");
    expect(utcWeekKey(at("2026-01-01"))).toBe("2026-W01");
    expect(utcWeekKey(at("2026-01-04"))).toBe("2026-W01"); // Sunday
    expect(utcWeekKey(at("2026-01-05"))).toBe("2026-W02");
  });

  it("handles a 53-week year", () => {
    // 2026 starts on a Thursday → 53 ISO weeks; 2027-01-01 is a Friday.
    expect(utcWeekKey(at("2026-12-28"))).toBe("2026-W53");
    expect(utcWeekKey(at("2027-01-01"))).toBe("2026-W53");
    expect(utcWeekKey(at("2027-01-04"))).toBe("2027-W01");
  });

  it("is stable across the UTC day, not the local one", () => {
    expect(utcWeekKey(new Date("2026-11-16T00:00:00Z"))).toBe(utcWeekKey(new Date("2026-11-16T23:59:59Z")));
  });
});

describe("weekDates", () => {
  it("returns Monday-first dates that all belong to the week", () => {
    const days = weekDates("2026-W47");
    expect(days).toHaveLength(7);
    expect(days[0]).toBe("2026-11-16");
    expect(days[6]).toBe("2026-11-22");
    for (const day of days) expect(utcWeekKey(new Date(`${day}T12:00:00Z`))).toBe("2026-W47");
  });

  it("crosses the year boundary correctly", () => {
    expect(weekDates("2026-W01")).toEqual([
      "2025-12-29", "2025-12-30", "2025-12-31",
      "2026-01-01", "2026-01-02", "2026-01-03", "2026-01-04",
    ]);
    expect(weekDates("2026-W53")[0]).toBe("2026-12-28");
  });

  it("has a glyph per day", () => {
    expect(WEEKDAY_GLYPHS).toHaveLength(7);
  });
});
