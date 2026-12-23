import { describe, expect, test } from "bun:test";
import { formatDate, isCalendarDate } from "./date-value";

describe("isCalendarDate", () => {
  test("accepts real days from 1900 to 2999", () => {
    expect(isCalendarDate("2028-02-29")).toBe(true);
    expect(isCalendarDate("1900-01-01")).toBe(true);
  });

  test("refuses impossible days, half typed years and other shapes", () => {
    for (const value of ["2026-02-29", "0202-01-01", "3000-01-01", "2026-1-1", ""]) {
      expect(isCalendarDate(value)).toBe(false);
    }
  });
});

describe("formatDate", () => {
  test("shows the stored day without a time zone shift", () => {
    const zone = process.env.TZ;
    for (const timeZone of ["Pacific/Kiritimati", "Pacific/Pago_Pago"]) {
      process.env.TZ = timeZone;
      expect(formatDate("2026-03-01", "en-US")).toBe("Mar 1, 2026");
    }
    process.env.TZ = zone;
  });

  test("shows an unreadable value as it is", () => {
    expect(formatDate("soon", "en-US")).toBe("soon");
  });
});
