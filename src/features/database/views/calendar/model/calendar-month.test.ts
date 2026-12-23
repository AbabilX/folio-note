import { describe, expect, test } from "bun:test";
import { dayAfterArrow, monthLabel, monthOf, shiftMonth, weekdayLabels, weeksOf } from "./calendar-month";

describe("calendar month", () => {
  test("draws only the weeks that touch the month", () => {
    const weeks = weeksOf("2027-02", 1);
    expect(weeks.length).toBe(4);
    expect(weeks[0][0]).toBe("2027-02-01");
    expect(weeksOf("2026-08", 1).length).toBe(6);
    expect(weeksOf("2026-12", 7)[0][0]).toBe("2026-11-29");
  });

  test("moves between months over a year end", () => {
    expect(monthOf("2026-12-24")).toBe("2026-12");
    expect(shiftMonth("2026-12", 1)).toBe("2027-01");
    expect(shiftMonth("2026-01", -1)).toBe("2025-12");
  });

  test("names the month and the weekdays in the week's order", () => {
    expect(monthLabel("2026-12", "en-US")).toBe("December 2026");
    expect(weekdayLabels(weeksOf("2026-12", 7)[0], "en-US")[0]).toBe("Sun");
  });

  test("arrows step one day or one week", () => {
    expect(dayAfterArrow("2026-12-31", "ArrowRight")).toBe("2027-01-01");
    expect(dayAfterArrow("2026-12-10", "ArrowUp")).toBe("2026-12-03");
    expect(dayAfterArrow("2026-12-10", "a")).toBeNull();
  });
});
