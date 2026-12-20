import { describe, expect, test } from "bun:test";
import { blockHunks, blockKey, blockText, hunkLineCounts, parseDoc, revertHunks } from "./review-diff";

const p = (text: string) => ({ type: "paragraph", content: [{ type: "text", text }] });
const doc = (...texts: string[]) => ({ type: "doc", content: texts.map(p) });

describe("parseDoc", () => {
  test("reads empty and broken bodies as an empty doc", () => {
    expect(parseDoc("")).toEqual({ type: "doc", content: [] });
    expect(parseDoc("{not json")).toEqual({ type: "doc", content: [] });
    expect(parseDoc(JSON.stringify(doc("a")))).toEqual(doc("a"));
  });
});

describe("blockKey", () => {
  test("ignores key order", () => {
    expect(blockKey({ type: "paragraph", attrs: { a: 1, b: 2 } })).toBe(blockKey({ attrs: { b: 2, a: 1 }, type: "paragraph" }));
  });

  test("ignores table layout attributes the editor adds, so an untouched table is not a user change", () => {
    const agent = { type: "tableCell", attrs: { colspan: 1, rowspan: 1, colwidth: null, background: null }, content: [p("a")] };
    const editor = { type: "tableCell", attrs: { colspan: 1, rowspan: 1, colwidth: [120], background: "" }, content: [p("a")] };
    expect(blockKey({ type: "table", content: [{ type: "tableRow", content: [agent] }] })).toBe(
      blockKey({ type: "table", content: [{ type: "tableRow", content: [editor] }] }),
    );
    const coloured = { ...editor, attrs: { ...editor.attrs, background: "red" } };
    expect(blockKey(coloured)).not.toBe(blockKey(agent));
  });
});

describe("blockText", () => {
  test("joins nested text", () => {
    const list = { type: "bulletList", content: [{ type: "listItem", content: [p("one")] }, { type: "listItem", content: [p("two")] }] };
    expect(blockText(list)).toBe("one\ntwo");
  });
});

describe("blockHunks", () => {
  test("finds replaced, inserted and removed blocks", () => {
    const hunks = blockHunks(doc("a", "b", "c", "d"), doc("a", "B", "c", "x", "d"));
    expect(hunks).toEqual([
      { oldFrom: 1, oldTo: 2, newFrom: 1, newTo: 2 },
      { oldFrom: 3, oldTo: 3, newFrom: 3, newTo: 4 },
    ]);
    expect(blockHunks(doc("a", "b"), doc("a"))).toEqual([{ oldFrom: 1, oldTo: 2, newFrom: 1, newTo: 1 }]);
  });

  test("no hunks for equal docs", () => {
    expect(blockHunks(doc("a"), doc("a"))).toEqual([]);
  });

  test("a created page is one insertion", () => {
    expect(blockHunks(parseDoc(""), doc("a", "b"))).toEqual([{ oldFrom: 0, oldTo: 0, newFrom: 0, newTo: 2 }]);
  });
});

describe("revertHunks", () => {
  test("puts the old blocks back for the chosen hunks only", () => {
    const before = doc("a", "b", "c");
    const after = doc("a", "B", "c", "x");
    const hunks = blockHunks(before, after);
    expect(revertHunks(before, after, [hunks[1]])).toEqual(doc("a", "B", "c"));
    expect(revertHunks(before, after, hunks)).toEqual(before);
  });
});

describe("hunkLineCounts", () => {
  test("counts text lines on each side", () => {
    const before = doc("a");
    const after = doc("x", "y");
    const [hunk] = blockHunks(before, after);
    expect(hunkLineCounts(before, after, hunk)).toEqual({ added: 2, removed: 1 });
  });
});
