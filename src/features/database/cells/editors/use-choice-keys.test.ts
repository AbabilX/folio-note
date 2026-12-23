import { describe, expect, test } from "bun:test";
import type { KeyboardEvent } from "react";
import { choiceKeyHandler } from "./use-choice-keys";

function press(key: string, state: { query?: string; count?: number; highlighted?: number } = {}, native = {}) {
  const log: string[] = [];
  const handle = choiceKeyHandler({
    query: "",
    count: 3,
    highlighted: 0,
    ...state,
    setHighlighted: (index) => log.push(`show ${index}`),
    pick: (index) => log.push(`pick ${index}`),
    removeLast: () => log.push("remove"),
    finish: () => log.push("finish"),
  });
  handle({ key, nativeEvent: { isComposing: false, ...native }, preventDefault: () => log.push("handled") } as unknown as KeyboardEvent);
  return log;
}

describe("choice keys", () => {
  test("arrows walk through the list and stop at the ends", () => {
    expect(press("ArrowDown")).toEqual(["show 1", "handled"]);
    expect(press("ArrowUp")).toEqual(["show 0", "handled"]);
    expect(press("ArrowDown", { highlighted: -1 })).toEqual(["show 0", "handled"]);
  });

  test("Enter picks the marked row, or finishes when nothing is marked", () => {
    expect(press("Enter", { highlighted: 2 })).toEqual(["pick 2", "handled"]);
    expect(press("Enter", { highlighted: -1 })).toEqual(["finish", "handled"]);
    expect(press("Enter", { highlighted: 0, count: 0, query: "zz" })).toEqual(["finish", "handled"]);
  });

  test("Backspace removes the last one only when nothing is typed", () => {
    expect(press("Backspace")).toEqual(["remove", "handled"]);
    expect(press("Backspace", { query: "a" })).toEqual([]);
  });

  test("a Bangla input method keeps its own Enter", () => {
    expect(press("Enter", {}, { isComposing: true })).toEqual([]);
    expect(press("Enter", {}, { keyCode: 229 })).toEqual([]);
  });
});
