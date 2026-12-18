import { describe, expect, test } from "bun:test";
import type { JSONContent } from "@tiptap/react";
import { changedBlockIndexes } from "./block-diff";

function paragraph(text: string): JSONContent {
  return { type: "paragraph", content: [{ type: "text", text }] };
}

function doc(...texts: string[]): JSONContent {
  return { type: "doc", content: texts.map(paragraph) };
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
