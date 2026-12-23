import { describe, expect, test } from "bun:test";
import type { JSONContent } from "@tiptap/core";
import { blockRange } from "./block-range";
import { addEmptyBlock, deleteBlocks, duplicateBlocks } from "./edit-blocks";
import { indentBlocks, outdentBlocks } from "./indent-blocks";
import type { BlockChange } from "./move-blocks";
import { bullets, columns, draw, headlessEditor, image, numbers, paragraph, pickOf, sampleTable, todos, toggle } from "./sample-blocks";

type Edit = typeof deleteBlocks;

function after(edit: Edit, blocks: JSONContent[], anchor: string, head = anchor) {
  const { state } = headlessEditor(...blocks);
  const change = edit(state, blockRange(state.doc, pickOf(state.doc, anchor, head))!) as BlockChange | null;
  if (!change) return "refused";
  change.tr.doc.check();
  return `${draw(change.tr.doc)} | ${blockRange(change.tr.doc, change.pick)!.nodes.map(draw).join(" ")}`;
}

describe("deleting picked blocks", () => {
  test("the next block is picked, or the one before at the end", () => {
    expect(after(deleteBlocks, [paragraph("a"), paragraph("b"), paragraph("c")], "b")).toBe("a c | c");
    expect(after(deleteBlocks, [paragraph("a"), paragraph("b"), sampleTable()], "b", "h1")).toBe("a | a");
  });

  test("the last thing on the page leaves one empty line", () => {
    expect(after(deleteBlocks, [sampleTable()], "h1")).toBe("_ | _");
    expect(after(deleteBlocks, [paragraph("a"), bullets("b")], "a", "b")).toBe("_ | _");
  });

  test("items, and the list with the last one", () => {
    expect(after(deleteBlocks, [bullets("a", "b", "c")], "b")).toBe("-[a, c] | c");
    expect(after(deleteBlocks, [paragraph("p"), bullets("a")], "a")).toBe("p | p");
    expect(after(deleteBlocks, [bullets(["a", bullets("a1")])], "a1")).toBe("-[a] | a");
  });

  test("columns and toggles stay valid", () => {
    expect(after(deleteBlocks, [columns([paragraph("l")], [paragraph("r")])], "l")).toBe("C{_|r} | _");
    expect(after(deleteBlocks, [toggle("t", paragraph("x"), paragraph("y"))], "x", "y")).toBe("T:t{_} | _");
    expect(after(deleteBlocks, [columns([paragraph("l")], [paragraph("r")]), paragraph("p")], "l", "r")).toBe("p | p");
  });
});

describe("duplicating picked blocks", () => {
  test("the copy comes right after and is picked", () => {
    expect(after(duplicateBlocks, [paragraph("a"), image("i"), paragraph("b")], "a")).toBe("a a image:i b | a");
    expect(after(duplicateBlocks, [paragraph("a"), sampleTable(), paragraph("b")], "a", "h1")).toBe("a table(h1h2abcd) a table(h1h2abcd) b | a table(h1h2abcd)");
  });

  test("items are copied inside their list with children and ticks", () => {
    const list = todos(["a", todos("a1")], "b");
    list.content![0].attrs = { checked: true };
    expect(after(duplicateBlocks, [list], "a")).toBe("x[✓a{x[a1]}, ✓a{x[a1]}, b] | ✓a{x[a1]}");
  });

  test("inside columns and toggles", () => {
    expect(after(duplicateBlocks, [columns([paragraph("l")], [paragraph("r")])], "r")).toBe("C{l|r r} | r");
    expect(after(duplicateBlocks, [toggle("t", paragraph("x"))], "x")).toBe("T:t{x x} | x");
  });
});

describe("an empty line from the plus button", () => {
  const add = (blocks: JSONContent[], name: string, side: "before" | "after") => {
    const { state } = headlessEditor(...blocks);
    const tr = addEmptyBlock(state, pickOf(state.doc, name).anchor, side, "/")!;
    tr.doc.check();
    return { page: draw(tr.doc), line: tr.selection.$from.parent.textContent, offset: tr.selection.$from.parentOffset };
  };

  test("goes below or above and takes the cursor", () => {
    expect(add([paragraph("a"), paragraph("b")], "a", "after")).toEqual({ page: "a / b", line: "/", offset: 1 });
    expect(add([sampleTable()], "h1", "before")).toEqual({ page: "/ table(h1h2abcd)", line: "/", offset: 1 });
  });

  test("between items it opens the list, inside columns and toggles it stays inside", () => {
    expect(add([numbers("1", "2", "3")], "2", "after").page).toBe("1[1, 2] / 1[3]");
    expect(add([bullets("a")], "a", "after").page).toBe("-[a] /");
    expect(add([columns([paragraph("l")], [paragraph("r")])], "l", "after").page).toBe("C{l /|r}");
    expect(add([toggle("t", paragraph("x"))], "x", "before").page).toBe("T:t{/ x}");
  });

  test("an empty line is used again instead of adding another", () => {
    const { state } = headlessEditor(paragraph("a"), paragraph());
    const tr = addEmptyBlock(state, 3, "after", "/")!;
    expect(draw(tr.doc)).toBe("a /");
  });
});

describe("Tab on picked items", () => {
  test("goes under the item above", () => {
    expect(after(indentBlocks, [bullets("a", "b", "c")], "b", "c")).toBe("-[a{-[b, c]}] | b c");
    expect(after(indentBlocks, [bullets(["a", bullets("a1")], "b")], "b")).toBe("-[a{-[a1, b]}] | b");
    expect(after(indentBlocks, [bullets(["a", todos("a1")], "b")], "b")).toBe("-[a{x[a1] -[b]}] | b");
  });

  test("the first item and plain blocks cannot go deeper", () => {
    expect(after(indentBlocks, [bullets("a", "b")], "a")).toBe("refused");
    expect(after(indentBlocks, [paragraph("a"), paragraph("b")], "b")).toBe("refused");
  });

  test("Shift+Tab goes back out and keeps the reading order", () => {
    expect(after(outdentBlocks, [bullets(["a", bullets("b", "c", "d")], "e")], "c")).toBe("-[a{-[b]}, c{-[d]}, e] | c{-[d]}");
    expect(after(outdentBlocks, [bullets(["a", bullets("b")])], "b")).toBe("-[a, b] | b");
    expect(after(outdentBlocks, [bullets(["a", bullets("b", "c"), paragraph("more")])], "b", "c")).toBe("-[a, b, c{more}] | b c{more}");
  });

  test("an item under another kind of list keeps its kind", () => {
    expect(after(outdentBlocks, [bullets(["a", todos("b", "c")], "e")], "b")).toBe("-[a] x[b{x[c]}] -[e] | b{x[c]}");
  });

  test("an item that is not nested stays", () => {
    expect(after(outdentBlocks, [bullets("a")], "a")).toBe("refused");
  });
});
