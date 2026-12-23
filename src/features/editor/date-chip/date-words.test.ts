import { describe, expect, test } from "bun:test";
import { datesForWords } from "./date-words";

const TODAY = "2026-12-24";
const dates = (words: string, today = TODAY) => datesForWords(words, today);

describe("date words", () => {
  test("reads today, tomorrow, yesterday and their beginnings", () => {
    expect(dates("today")).toEqual(["2026-12-24"]);
    expect(dates("Tomorrow")).toEqual(["2026-12-25"]);
    expect(dates("yes")).toEqual(["2026-12-23"]);
    expect(dates("tom", "2026-12-31")).toEqual(["2027-01-01"]);
  });

  test("reads the Bangla words", () => {
    expect(dates("আজ")).toEqual(["2026-12-24"]);
    expect(dates("কাল")).toEqual(["2026-12-25"]);
    expect(dates("পরশু")).toEqual(["2026-12-26"]);
  });

  test("reads weekdays as the coming one, never today", () => {
    expect(dates("fri")).toEqual(["2026-12-25"]);
    expect(dates("thursday")).toEqual(["2026-12-31"]);
    expect(dates("next monday")).toEqual(["2026-12-28"]);
    expect(dates("next m")).toEqual(["2026-12-28"]);
  });

  test("reads a day and month in both orders", () => {
    expect(dates("30 dec")).toEqual(["2026-12-30"]);
    expect(dates("dec 30")).toEqual(["2026-12-30"]);
    expect(dates("2 january")).toEqual(["2027-01-02"]);
    expect(dates("24 dec")).toEqual(["2026-12-24"]);
    expect(dates("23 dec")).toEqual(["2027-12-23"]);
    expect(dates("5 mar 2030")).toEqual(["2030-03-05"]);
  });

  test("handles month ends and leap days", () => {
    expect(dates("31 apr")).toEqual([]);
    expect(dates("29 feb")).toEqual(["2028-02-29"]);
    expect(dates("29 feb 2027")).toEqual([]);
  });

  test("reads in N days and ISO dates", () => {
    expect(dates("in 3 days")).toEqual(["2026-12-27"]);
    expect(dates("in 1 day", "2028-02-28")).toEqual(["2028-02-29"]);
    expect(dates("in 8 days")).toEqual(["2027-01-01"]);
    expect(dates("2026-12-30")).toEqual(["2026-12-30"]);
  });

  test("ignores words that are not a date", () => {
    for (const words of ["", "to", "month", "plan", "next", "in days", "in 999999999 days", "2026-02-30", "32 dec", "dec", "today plan"]) {
      expect(dates(words)).toEqual([]);
    }
  });

  test("object property names are not date words", () => {
    for (const words of ["constructor", "toString", "__proto__", "next constructor"]) expect(dates(words)).toEqual([]);
  });
});
