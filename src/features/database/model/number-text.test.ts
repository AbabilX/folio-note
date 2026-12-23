import { describe, expect, test } from "bun:test";
import { toPlainNumber } from "./number-text";

describe("toPlainNumber", () => {
  test("keeps a plain decimal and cleans it like the store does", () => {
    const cases: [string, string][] = [["7", "7"], [" -12.5 ", "-12.5"], ["007", "7"], ["12.50", "12.5"], ["5.", "5"], [".5", "0.5"], ["-0", "0"], ["+3", "3"], ["\u22124", "-4"]];
    for (const [typed, stored] of cases) expect(toPlainNumber(typed)).toBe(stored);
  });

  test("reads thousands, currency signs and Bangla digits", () => {
    const cases: [string, string][] = [["1,234.50", "1234.5"], ["1,23,456", "123456"], ["$1,200", "1200"], ["৳ ৫০০", "500"], ["১২.৫", "12.5"], ["-১,২৩৪", "-1234"]];
    for (const [typed, stored] of cases) expect(toPlainNumber(typed)).toBe(stored);
  });

  test("nothing typed clears the cell", () => {
    expect(toPlainNumber("   ")).toBeNull();
  });

  test("refuses text, exponents and numbers that are too long", () => {
    for (const typed of ["abc", "1e5", "NaN", "1,5", "1.2.3", "-", ".", "12px", "9".repeat(16), "0.12345678901"]) {
      expect(toPlainNumber(typed)).toBeUndefined();
    }
  });
});
