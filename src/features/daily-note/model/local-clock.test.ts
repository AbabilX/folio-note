import { describe, expect, test } from "bun:test";
import { isDateTitle, localDate, localTime, shiftDate } from "./local-clock";

describe("localDate and localTime", () => {
  test("use the computer's own clock, padded", () => {
    const morning = new Date(2026, 0, 5, 7, 4);
    expect(localDate(morning)).toBe("2026-01-05");
    expect(localTime(morning)).toBe("07:04");
  });

  test("late evening stays on the same local day", () => {
    const night = new Date(2026, 11, 20, 23, 59);
    expect(localDate(night)).toBe("2026-12-20");
    expect(localTime(night)).toBe("23:59");
  });
});

describe("shiftDate", () => {
  test("moves by days across month and year ends", () => {
    expect(shiftDate("2026-12-31", 1)).toBe("2027-01-01");
    expect(shiftDate("2026-01-01", -1)).toBe("2025-12-31");
    expect(shiftDate("2026-03-01", -1)).toBe("2026-02-28");
  });

  test("knows leap years", () => {
    expect(shiftDate("2028-02-28", 1)).toBe("2028-02-29");
    expect(shiftDate("2026-02-28", 1)).toBe("2026-03-01");
  });

  test("is not fooled by daylight saving changes", () => {
    expect(shiftDate("2026-03-08", 1)).toBe("2026-03-09");
    expect(shiftDate("2026-11-01", -1)).toBe("2026-10-31");
  });
});

describe("isDateTitle", () => {
  test("accepts real dates only", () => {
    expect(isDateTitle("2026-12-20")).toBe(true);
    expect(isDateTitle("2026-02-30")).toBe(false);
    expect(isDateTitle("2026-1-5")).toBe(false);
    expect(isDateTitle("Today")).toBe(false);
    expect(isDateTitle("2026-12-20 notes")).toBe(false);
  });
});
