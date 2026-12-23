import { describe, expect, test } from "bun:test";
import { dateLabel } from "./date-label";

const TODAY = "2026-12-24";

describe("date chip label", () => {
  test("names the days next to today", () => {
    expect(dateLabel("2026-12-24", TODAY)).toBe("Today");
    expect(dateLabel("2026-12-25", TODAY)).toBe("Tomorrow");
    expect(dateLabel("2026-12-23", TODAY)).toBe("Yesterday");
  });

  test("uses the weekday for the next 6 days only", () => {
    expect(dateLabel("2026-12-26", TODAY)).toBe("Saturday");
    expect(dateLabel("2026-12-30", TODAY)).toBe("Wednesday");
    expect(dateLabel("2026-12-31", TODAY)).toBe("31 Dec");
  });

  test("adds the year when it is another year", () => {
    expect(dateLabel("2027-01-02", TODAY)).toBe("2 Jan 2027");
    expect(dateLabel("2026-01-02", TODAY)).toBe("2 Jan");
    expect(dateLabel("2027-01-01", "2026-12-31")).toBe("Tomorrow");
  });
});
