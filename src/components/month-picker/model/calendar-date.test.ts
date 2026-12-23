import { describe, expect, test } from "bun:test";
import { addDays, addMonths, daysBetween, daysInMonth, isoDate, weekdayIndex } from "./calendar-date";

describe("calendar dates", () => {
  test("adds days over month and year ends", () => {
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
    expect(addDays("2026-03-01", -1)).toBe("2026-02-28");
    expect(addDays("2028-02-28", 1)).toBe("2028-02-29");
  });

  test("adds months and keeps inside the shorter month", () => {
    expect(addMonths("2026-01-31", 1)).toBe("2026-02-28");
    expect(addMonths("2028-01-31", 1)).toBe("2028-02-29");
    expect(addMonths("2026-12-15", 1)).toBe("2027-01-15");
    expect(addMonths("2026-01-15", -1)).toBe("2025-12-15");
  });

  test("knows month lengths, weekdays and distances", () => {
    expect(daysInMonth(2100, 2)).toBe(28);
    expect(daysInMonth(2000, 2)).toBe(29);
    expect(weekdayIndex("2026-12-24")).toBe(4);
    expect(daysBetween("2026-12-30", "2027-01-02")).toBe(3);
    expect(isoDate(2026, 1, 5)).toBe("2026-01-05");
  });

  test("never leaves the supported years", () => {
    expect(addDays("2999-12-31", 1)).toBe("2999-12-31");
    expect(addMonths("1900-01-15", -1)).toBe("1900-01-15");
  });
});
