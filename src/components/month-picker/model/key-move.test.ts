import { describe, expect, test } from "bun:test";
import { dateForKey } from "./key-move";

describe("month picker keys", () => {
  test("arrows move by day and week", () => {
    expect(dateForKey("2026-12-31", "ArrowRight")).toBe("2027-01-01");
    expect(dateForKey("2027-01-01", "ArrowLeft")).toBe("2026-12-31");
    expect(dateForKey("2026-12-31", "ArrowDown")).toBe("2027-01-07");
    expect(dateForKey("2026-12-31", "ArrowUp")).toBe("2026-12-24");
  });

  test("PageUp and PageDown move by month", () => {
    expect(dateForKey("2026-03-31", "PageUp")).toBe("2026-02-28");
    expect(dateForKey("2026-12-31", "PageDown")).toBe("2027-01-31");
  });

  test("other keys are left alone", () => {
    expect(dateForKey("2026-12-31", "Enter")).toBeNull();
    expect(dateForKey("2026-12-31", "Escape")).toBeNull();
  });
});
