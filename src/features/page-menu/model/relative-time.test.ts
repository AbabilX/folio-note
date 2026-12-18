import { describe, expect, test } from "bun:test";
import { exactTime, lastEditedLabel } from "./relative-time";

const minute = 60_000;
const now = new Date(2026, 11, 18, 15, 0).getTime();

describe("lastEditedLabel", () => {
  test("recent edits read as relative time", () => {
    expect(lastEditedLabel(now - 20_000, now)).toBe("just now");
    expect(lastEditedLabel(now - minute, now)).toBe("1 minute ago");
    expect(lastEditedLabel(now - 5 * minute, now)).toBe("5 minutes ago");
    expect(lastEditedLabel(now - 3 * 60 * minute, now)).toBe("3 hours ago");
    expect(lastEditedLabel(now - 2 * 24 * 60 * minute, now)).toBe("2 days ago");
  });

  test("older edits show the date", () => {
    expect(lastEditedLabel(new Date(2026, 0, 3).getTime(), now)).toBe("Jan 3, 2026");
  });
});

describe("exactTime", () => {
  test("shows the date and the time", () => {
    expect(exactTime(new Date(2026, 11, 18, 15, 4).getTime())).toBe("Dec 18, 2026 at 3:04 PM");
  });
});
