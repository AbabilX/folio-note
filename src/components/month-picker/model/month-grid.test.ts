import { describe, expect, test } from "bun:test";
import { monthWeeks } from "./month-grid";

describe("month grid", () => {
  test("starts every week on Monday and leaves blanks outside the month", () => {
    const weeks = monthWeeks("2026-12-24");
    expect(weeks[0]).toEqual([null, "2026-12-01", "2026-12-02", "2026-12-03", "2026-12-04", "2026-12-05", "2026-12-06"]);
    expect(weeks.at(-1)).toEqual(["2026-12-28", "2026-12-29", "2026-12-30", "2026-12-31", null, null, null]);
  });

  test("holds 29 February in a leap year", () => {
    expect(monthWeeks("2028-02-01").flat().filter(Boolean)).toHaveLength(29);
  });
});
