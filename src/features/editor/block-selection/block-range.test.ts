import { describe, expect, test } from "bun:test";
import { blockRange, wholeListRange } from "./block-range";
import { bullets, columns, docOf, draw, heading, paragraph, pickOf, posOf, toggle } from "./sample-blocks";

function drawn(doc: ReturnType<typeof docOf>, anchor: string, head = anchor) {
  return blockRange(doc, pickOf(doc, anchor, head))?.nodes.map(draw) ?? null;
}

describe("the run of blocks between two picked blocks", () => {
  test("one block", () => {
    const doc = docOf(paragraph("a"), paragraph("b"));
    expect(drawn(doc, "b")).toEqual(["b"]);
    expect(blockRange(doc, pickOf(doc, "b"))).toMatchObject({ from: 3, to: 6, startIndex: 1, endIndex: 1, depth: 0 });
  });

  test("works in both directions", () => {
    const doc = docOf(paragraph("a"), heading("b"), paragraph("গ"));
    expect(drawn(doc, "a", "গ")).toEqual(["a", "#b", "গ"]);
    expect(drawn(doc, "গ", "a")).toEqual(["a", "#b", "গ"]);
  });

  test("items of one list stay items", () => {
    const doc = docOf(bullets("a", "b", "c"));
    const range = blockRange(doc, pickOf(doc, "a", "b"))!;
    expect(range.container.type.name).toBe("bulletList");
    expect(range.nodes).toHaveLength(2);
  });

  test("a nested item and its parent give the parent", () => {
    const doc = docOf(bullets(["a", bullets("a1")], "b"));
    expect(blockRange(doc, pickOf(doc, "a1", "a"))!.nodes.map((node) => node.textContent)).toEqual(["aa1"]);
    expect(blockRange(doc, pickOf(doc, "a1", "b"))!.nodes).toHaveLength(2);
  });

  test("leaving a list takes the whole list", () => {
    const doc = docOf(paragraph("p"), bullets("a", "b"));
    expect(drawn(doc, "p", "a")).toEqual(["p", "-[a, b]"]);
  });

  test("two sides of a column layout give the whole layout", () => {
    const doc = docOf(columns([paragraph("l")], [paragraph("r")]), paragraph("end"));
    expect(drawn(doc, "l", "r")).toEqual(["C{l|r}"]);
  });

  test("inside a toggle only its content is taken", () => {
    const doc = docOf(toggle("t", paragraph("x"), paragraph("y")));
    expect(drawn(doc, "x", "y")).toEqual(["x", "y"]);
  });

  test("a place that is not a block gives nothing", () => {
    const doc = docOf(toggle("t", paragraph("x")));
    expect(blockRange(doc, { anchor: 1, head: 1 })).toBeNull();
    expect(blockRange(doc, { anchor: 3, head: 3 })).toBeNull();
    expect(blockRange(doc, { anchor: -1, head: 0 })).toBeNull();
    expect(blockRange(doc, { anchor: 0, head: 999 })).toBeNull();
  });
});

describe("wholeListRange", () => {
  test("every item of a list becomes the list itself", () => {
    const doc = docOf(paragraph("p"), bullets("a", "b"));
    const range = wholeListRange(doc, blockRange(doc, pickOf(doc, "a", "b"))!);
    expect(range.nodes.map(draw)).toEqual(["-[a, b]"]);
    expect(range.container.type.name).toBe("doc");
  });

  test("some items stay items", () => {
    const doc = docOf(bullets("a", "b"));
    expect(wholeListRange(doc, blockRange(doc, pickOf(doc, "a"))!).from).toBe(posOf(doc, "a"));
  });
});
