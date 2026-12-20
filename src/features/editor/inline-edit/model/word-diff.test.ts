import { describe, expect, test } from "bun:test";
import { diffWords, diffStats } from "./word-diff";

function join(parts: { kind: string; text: string }[], kind: string) {
  return parts.filter((part) => part.kind === kind || part.kind === "same").map((part) => part.text).join("");
}

describe("diffWords", () => {
  test("marks nothing when the texts match", () => {
    expect(diffWords("same text", "same text")).toEqual([{ kind: "same", text: "same text" }]);
  });

  test("finds a replaced word", () => {
    const parts = diffWords("the quick fox", "the slow fox");
    expect(parts).toContainEqual({ kind: "removed", text: "quick" });
    expect(parts).toContainEqual({ kind: "added", text: "slow" });
  });

  test("rebuilds both texts exactly", () => {
    const before = "Hello, world! This is a test.\n\nSecond line.";
    const after = "Hi, world! This was a test.\nNew line.";
    const parts = diffWords(before, after);
    expect(join(parts, "removed")).toBe(before);
    expect(join(parts, "added")).toBe(after);
  });

  test("merges neighbouring parts of the same kind", () => {
    const parts = diffWords("a b c", "x y z");
    expect(parts).toEqual([
      { kind: "removed", text: "a b c" },
      { kind: "added", text: "x y z" },
    ]);
  });

  test("keeps Bangla words whole", () => {
    const parts = diffWords("আমি ভাত খাই", "আমি রুটি খাই");
    expect(parts).toContainEqual({ kind: "removed", text: "ভাত" });
    expect(parts).toContainEqual({ kind: "added", text: "রুটি" });
  });

  test("falls back to remove-all then add-all for huge texts", () => {
    const before = Array.from({ length: 3000 }, (_, index) => `w${index}`).join(" ");
    const after = Array.from({ length: 3000 }, (_, index) => `v${index}`).join(" ");
    expect(diffWords(before, after)).toEqual([
      { kind: "removed", text: before },
      { kind: "added", text: after },
    ]);
  });

  test("handles empty sides", () => {
    expect(diffWords("", "new")).toEqual([{ kind: "added", text: "new" }]);
    expect(diffWords("old", "")).toEqual([{ kind: "removed", text: "old" }]);
  });
});

describe("diffStats", () => {
  test("counts words added and removed", () => {
    expect(diffStats(diffWords("one two three", "one four"))).toEqual({ added: 1, removed: 2 });
  });
});
