import { describe, expect, test } from "bun:test";
import { cleanLine, cleanName, cleanText } from "./clean-text";

describe("clean text", () => {
  test("keeps line breaks, Bangla joiners and markup as typed", () => {
    expect(cleanText("one\r\ntwo\rthree")).toBe("one\ntwo\nthree");
    expect(cleanText("ক্\u200dষ <b>x</b>")).toBe("ক্\u200dষ <b>x</b>");
  });

  test("drops what the store refuses", () => {
    expect(cleanText("a\tb\u0000c\u202ed\u2066e")).toBe("a bcde");
    expect(cleanText("  \n ")).toBeNull();
  });

  test("cuts at 2000 characters, not in the middle of one", () => {
    expect([...cleanText("😀".repeat(2100))!].length).toBe(2000);
  });

  test("a line has no line break and a name has single spaces and a limit", () => {
    expect(cleanLine(" a\nb ")).toBe("a b");
    expect(cleanName("  Due \n  date ", 60)).toBe("Due date");
    expect(cleanName("অ".repeat(70), 60)).toBe("অ".repeat(60));
  });
});
