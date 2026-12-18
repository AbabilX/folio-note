import { describe, expect, test } from "bun:test";
import type { JSONContent } from "@tiptap/react";
import { changedBlockIndexes, diffBlocks } from "./block-diff";

function paragraph(text: string): JSONContent {
  return { type: "paragraph", content: [{ type: "text", text }] };
}

function doc(...texts: string[]): JSONContent {
  return { type: "doc", content: texts.map(paragraph) };
}

function manyBlocks(count: number): string[] {
  return Array.from({ length: count }, (_, index) => `block ${index}`);
}

describe("changedBlockIndexes", () => {
  test("identical docs have no changes", () => expect(changedBlockIndexes(doc("a", "b"), doc("a", "b"))).toEqual([]));
  test("finds an edited block", () => expect(changedBlockIndexes(doc("a", "b", "c"), doc("a", "x", "c"))).toEqual([1]));
  test("finds appended blocks", () => expect(changedBlockIndexes(doc("a"), doc("a", "b", "c"))).toEqual([1, 2]));
  test("removed blocks highlight nothing", () => expect(changedBlockIndexes(doc("a", "b"), doc("a"))).toEqual([]));
  test("an insert at the top marks only the new block", () => expect(changedBlockIndexes(doc("a", "b"), doc("n", "a", "b"))).toEqual([0]));
  test("a missing old doc marks every block", () => expect(changedBlockIndexes(null, doc("a", "b"))).toEqual([0, 1]));
  test("a missing new doc marks nothing", () => expect(changedBlockIndexes(doc("a"), null)).toEqual([]));
});

describe("diffBlocks", () => {
  test("unchanged docs report nothing", () => {
    expect(diffBlocks(doc("a", "b"), doc("a", "b"))).toEqual({ changed: [], removedAt: [] });
  });

  test("two separate edits mark only those blocks", () => {
    expect(diffBlocks(doc("a", "b", "c", "d", "e"), doc("a", "B", "c", "D", "e"))).toEqual({ changed: [1, 3], removedAt: [] });
  });

  test("inserts in two places mark only the new blocks", () => {
    expect(diffBlocks(doc("a", "b", "c"), doc("a", "x", "b", "c", "y"))).toEqual({ changed: [1, 4], removedAt: [] });
  });

  test("a deleted block in the middle is reported where it was", () => {
    expect(diffBlocks(doc("a", "b", "c"), doc("a", "c"))).toEqual({ changed: [], removedAt: [1] });
  });

  test("a deleted last block is reported at the end", () => {
    expect(diffBlocks(doc("a", "b"), doc("a"))).toEqual({ changed: [], removedAt: [1] });
  });

  test("a deletion plus an edit elsewhere reports both", () => {
    expect(diffBlocks(doc("a", "b", "c", "d"), doc("a", "c", "D"))).toEqual({ changed: [2], removedAt: [1] });
  });

  test("a moved block shows as one changed block", () => {
    const result = diffBlocks(doc("a", "b", "c"), doc("a", "c", "b"));
    expect(result.changed).toHaveLength(1);
  });

  test("a replaced block is an edit, not a deletion", () => {
    expect(diffBlocks(doc("a", "b", "c"), doc("a", "z", "c"))).toEqual({ changed: [1], removedAt: [] });
  });

  test("huge docs fall back to trimming the shared start and end", () => {
    const before = manyBlocks(2500);
    const after = [...before];
    after[10] = "edited";
    after[2000] = "edited too";
    expect(diffBlocks(doc(...before), doc(...after)).changed).toHaveLength(1991);
  });
});
