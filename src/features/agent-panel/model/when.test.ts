import { describe, expect, test } from "bun:test";
import { whenLabel } from "./when";

const now = new Date(2026, 11, 19, 12, 0).getTime();

describe("whenLabel", () => {
  test("recent times are relative, older ones are dates", () => {
    expect(whenLabel(now - 20_000, now)).toBe("Just now");
    expect(whenLabel(now - 5 * 60_000, now)).toBe("5 min ago");
    expect(whenLabel(now - 3 * 3_600_000, now)).toBe("3 h ago");
    expect(whenLabel(new Date(2026, 10, 2).getTime(), now)).toBe("Nov 2");
  });
});
