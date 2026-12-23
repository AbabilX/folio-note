import { describe, expect, test } from "bun:test";
import type { JSONContent } from "@tiptap/core";
import { Slice } from "@tiptap/pm/model";
import { TextSelection } from "@tiptap/pm/state";
import { lineAfterBlocks, pasteBlocks, sliceOfBlocks } from "./block-clipboard";
import { blockRange } from "./block-range";
import { pickedRange, showPick } from "./block-selection-plugin";
import { bullets, code, columns, draw, liveState, paragraph, pickOf, quote, sampleTable, textStart, toggle } from "./sample-blocks";

function copied(blocks: JSONContent[], anchor: string, head = anchor): Slice {
  const { doc } = liveState(...blocks);
  return sliceOfBlocks(blockRange(doc, pickOf(doc, anchor, head))!);
}

function paste(slice: Slice, blocks: JSONContent[], place: { picked: string } | { cursor: string } | { at: number }) {
  let state = liveState(...blocks);
  if ("picked" in place) state = state.apply(showPick(state.tr, pickOf(state.doc, place.picked)));
  else state = state.apply(state.tr.setSelection(TextSelection.create(state.doc, "at" in place ? place.at : textStart(state.doc, place.cursor))));
  const change = pasteBlocks(state, Slice.fromJSON(state.schema, slice.toJSON()));
  if (!change) return "not ours";
  change.tr.doc.check();
  const next = state.apply(showPick(change.tr, change.pick));
  return `${draw(next.doc)} | ${pickedRange(next)!.nodes.map(draw).join(" ")}`;
}

describe("copying picked blocks", () => {
  test("takes whole blocks, items keep their list", () => {
    const slice = copied([paragraph("a"), bullets("b", "c")], "b");
    expect(slice.openStart).toBe(0);
    expect(slice.content.content.map(draw)).toEqual(["-[b]"]);
    expect(copied([paragraph("ক"), sampleTable()], "ক", "h1").content.content.map(draw)).toEqual(["ক", "table(h1h2abcd)"]);
  });
});

describe("pasting copied blocks", () => {
  test("goes below the picked blocks and picks the copy", () => {
    expect(paste(copied([paragraph("x"), paragraph("y")], "x", "y"), [paragraph("a"), paragraph("b")], { picked: "a" })).toBe("a x y b | x y");
  });

  test("items join a list of the same kind", () => {
    expect(paste(copied([bullets("x", "y")], "x"), [bullets("a", "b")], { picked: "a" })).toBe("-[a, x, b] | x");
    expect(paste(copied([bullets("x")], "x"), [paragraph("a")], { picked: "a" })).toBe("a -[x] | x");
  });

  test("with a text cursor it never cuts the line in two", () => {
    expect(paste(copied([paragraph("x")], "x"), [paragraph("abc"), paragraph("d")], { cursor: "abc" })).toBe("abc x d | x");
  });

  test("an empty line is filled", () => {
    expect(paste(copied([sampleTable()], "h1"), [paragraph("a"), paragraph(), paragraph("b")], { at: 4 })).toBe("a table(h1h2abcd) b | table(h1h2abcd)");
  });

  test("a column layout inside a toggle goes below the toggle", () => {
    const layout = copied([columns([paragraph("l")], [paragraph("r")])], "l", "r");
    expect(paste(layout, [toggle("t", paragraph("x"))], { picked: "x" })).toBe("T:t{x} C{l|r} | C{l|r}");
  });

  test("code, cells and quotes use the normal paste", () => {
    const slice = copied([paragraph("x")], "x");
    expect(paste(slice, [code("c")], { cursor: "c" })).toBe("not ours");
    expect(paste(slice, [sampleTable()], { cursor: "a" })).toBe("not ours");
    expect(paste(slice, [quote("q")], { cursor: "q" })).toBe("not ours");
  });

  test("a slice cut from the middle of text uses the normal paste", () => {
    const { doc } = liveState(paragraph("hello"));
    expect(paste(doc.slice(2, 4), [paragraph("a")], { picked: "a" })).toBe("not ours");
  });
});

describe("pasting anything else on picked blocks", () => {
  test("gets an empty line below so nothing is replaced", () => {
    let state = liveState(paragraph("a"), paragraph("b"));
    state = state.apply(showPick(state.tr, pickOf(state.doc, "a")));
    const next = state.apply(lineAfterBlocks(state)!);
    expect(draw(next.doc)).toBe("a _ b");
    expect(next.selection.$from.parent.content.size).toBe(0);
    expect(pickedRange(next)).toBeNull();
  });
});
