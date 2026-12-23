import { describe, expect, test } from "bun:test";
import { parseQuickAdd } from "./quick-add";

const TODAY = "2026-12-24";
const parse = (typed: string) => parseQuickAdd(typed, TODAY);

describe("parseQuickAdd", () => {
  test("reads a date word at the end, in English and Bangla", () => {
    expect(parse("Pay rent tomorrow")).toEqual({ text: "Pay rent", date: "2026-12-25" });
    expect(parse("ভাড়া দিব কাল")).toEqual({ text: "ভাড়া দিব", date: "2026-12-25" });
    expect(parse("Call mom next monday")).toEqual({ text: "Call mom", date: "2026-12-28" });
    expect(parse("Send file 30 dec")).toEqual({ text: "Send file", date: "2026-12-30" });
    expect(parse("Review in 3 days")).toEqual({ text: "Review", date: "2026-12-27" });
    expect(parse("Pay @2026-12-30")).toEqual({ text: "Pay", date: "2026-12-30" });
    expect(parse("Pay @tomorrow")).toEqual({ text: "Pay", date: "2026-12-25" });
    expect(parse("Gym Friday")).toEqual({ text: "Gym", date: "2026-12-25" });
  });

  test("does not take a short word that only looks like a date", () => {
    for (const typed of ["Call Tom", "Enjoy the sun", "Then we wed", "He sat", "Say yes"]) {
      expect(parse(typed)).toEqual({ text: typed, date: null });
    }
  });

  test("keeps a date word alone as the task text", () => {
    expect(parse("tomorrow")).toEqual({ text: "tomorrow", date: null });
    expect(parse("   ")).toEqual({ text: "", date: null });
  });

  test("joins pasted lines into one and survives odd words", () => {
    expect(parse("one\ntwo   three")).toEqual({ text: "one two three", date: null });
    expect(parse("read constructor")).toEqual({ text: "read constructor", date: null });
    expect(parse("see toString")).toEqual({ text: "see toString", date: null });
  });
});
