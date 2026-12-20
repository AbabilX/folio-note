import { describe, expect, test } from "bun:test";
import { blockHunks } from "./review-diff";
import { hunkStatus, revertOnCurrent } from "./review-rebase";

const p = (text: string) => ({ type: "paragraph", content: [{ type: "text", text }] });
const doc = (...texts: string[]) => ({ type: "doc", content: texts.map(p) });

const before = doc("a", "b", "c");
const after = doc("a", "B", "c", "x");
const hunks = blockHunks(before, after);

describe("hunkStatus", () => {
  test("pending when the page still holds the agent blocks", () => {
    expect(hunkStatus(hunks[0], before, after, after)).toEqual({ state: "pending", currentFrom: 1, currentTo: 2 });
  });

  test("reverted when the old blocks are back", () => {
    expect(hunkStatus(hunks[0], before, after, doc("a", "b", "c", "x")).state).toBe("reverted");
  });

  test("conflict when the user changed the agent block", () => {
    expect(hunkStatus(hunks[0], before, after, doc("a", "mine", "c", "x")).state).toBe("conflict");
  });

  test("follows the agent blocks after the user added text elsewhere", () => {
    expect(hunkStatus(hunks[1], before, after, doc("top", "a", "B", "c", "x"))).toEqual({
      state: "pending",
      currentFrom: 4,
      currentTo: 5,
    });
  });
});

describe("revertOnCurrent", () => {
  test("reverts only agent blocks and keeps the user's later edits", () => {
    const current = doc("top", "a", "B", "c", "x");
    expect(revertOnCurrent(before, after, current, hunks)).toEqual(doc("top", "a", "b", "c"));
  });

  test("reverts a deletion back into place", () => {
    const old = doc("a", "b", "c");
    const cut = doc("a", "c");
    expect(revertOnCurrent(old, cut, doc("a", "c", "mine"), blockHunks(old, cut))).toEqual(doc("a", "b", "c", "mine"));
  });

  test("null when any chosen hunk conflicts", () => {
    expect(revertOnCurrent(before, after, doc("a", "mine", "c", "x"), hunks)).toBeNull();
  });

  test("skips hunks that are already reverted", () => {
    const current = doc("a", "b", "c", "x");
    expect(revertOnCurrent(before, after, current, hunks)).toEqual(before);
  });
});
