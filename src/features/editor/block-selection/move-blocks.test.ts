import { describe, expect, test } from "bun:test";
import type { JSONContent } from "@tiptap/core";
import { TextSelection } from "@tiptap/pm/state";
import { blockRange } from "./block-range";
import { moveBlocks } from "./move-blocks";
import { bullets, code, columns, draw, headlessEditor, image, numbers, paragraph, pickOf, sampleTable, textStart, todos, toggle } from "./sample-blocks";

function press(blocks: JSONContent[], names: string | [string, string], ...directions: ("up" | "down")[]) {
  const [anchor, head] = typeof names === "string" ? [names, names] : names;
  let state = headlessEditor(...blocks).state;
  let pick = pickOf(state.doc, anchor, head);
  for (const direction of directions) {
    const change = moveBlocks(state, blockRange(state.doc, pick)!, direction);
    if (!change) return "refused";
    change.tr.doc.check();
    state = state.apply(change.tr);
    pick = change.pick;
  }
  return `${draw(state.doc)} | ${blockRange(state.doc, pick)!.nodes.map(draw).join(" ")}`;
}

describe("moving picked blocks up and down", () => {
  test("one step past a neighbour, and back again", () => {
    expect(press([paragraph("a"), paragraph("b"), paragraph("c")], "b", "up")).toBe("b a c | b");
    expect(press([paragraph("a"), paragraph("b"), paragraph("c")], "b", "up", "down")).toBe("a b c | b");
  });

  test("several blocks together", () => {
    expect(press([paragraph("a"), image("i"), paragraph("b"), paragraph("c")], ["a", "b"], "down")).toBe("c a image:i b | a image:i b");
  });

  test("the first block cannot go up and the last cannot go down", () => {
    expect(press([paragraph("a"), paragraph("b")], "a", "up")).toBe("refused");
    expect(press([paragraph("a"), paragraph("b")], "b", "down")).toBe("refused");
    expect(press([paragraph("only")], "only", "down")).toBe("refused");
  });

  test("past a table, a toggle and a column layout in one step", () => {
    expect(press([sampleTable(), paragraph("p")], "p", "up")).toBe("p table(h1h2abcd) | p");
    expect(press([paragraph("p"), toggle("t", paragraph("x"))], "p", "down")).toBe("T:t{x} p | p");
    expect(press([paragraph("p"), columns([paragraph("l")], [paragraph("r")])], "p", "down")).toBe("C{l|r} p | p");
  });

  test("a table moves whole when its text is picked", () => {
    expect(press([paragraph("p"), sampleTable()], "a", "up")).toBe("table(h1h2abcd) p | table(h1h2abcd)");
  });
});

describe("list items", () => {
  test("move inside their list first", () => {
    expect(press([paragraph("p"), bullets("a", "b", "c")], "c", "up")).toBe("p -[a, c, b] | c");
    expect(press([numbers("1", "2", "3")], ["1", "2"], "down")).toBe("1[3, 1, 2] | 1 2");
  });

  test("then leave it past the block above or below", () => {
    expect(press([paragraph("p"), bullets("a", "b"), paragraph("q")], "a", "up")).toBe("-[a] p -[b] q | a");
    expect(press([paragraph("p"), bullets("a", "b"), paragraph("q")], "b", "down")).toBe("p -[a] q -[b] | b");
  });

  test("a list of one item moves as a list and joins the next one", () => {
    expect(press([bullets("a"), paragraph("p"), bullets("b", "c")], "a", "down", "down")).toBe("p -[b, a, c] | a");
  });

  test("children travel with their parent", () => {
    expect(press([bullets("a", ["b", todos("b1")])], "b", "up")).toBe("-[b{x[b1]}, a] | b{x[b1]}");
  });

  test("a nested item leaves to the outer list at both ends", () => {
    const list = () => [bullets("a", ["b", bullets("b1", "b2")], "c")];
    expect(press(list(), "b1", "up")).toBe("-[a, b1, b{-[b2]}, c] | b1");
    expect(press(list(), "b2", "down")).toBe("-[a, b{-[b1]}, b2, c] | b2");
  });

  test("the top item of the first list has nowhere to go", () => {
    expect(press([bullets("a", "b")], "a", "up")).toBe("refused");
    expect(press([bullets("a", "b")], ["a", "b"], "up")).toBe("refused");
  });
});

describe("toggles and columns", () => {
  test("blocks leave a toggle at its edges and it keeps an empty line", () => {
    expect(press([toggle("t", paragraph("x"), paragraph("y"))], "x", "up")).toBe("x T:t{y} | x");
    expect(press([toggle("t", paragraph("x"))], "x", "down")).toBe("T:t{_} x | x");
  });

  test("a list at the top of a toggle leaves it, not the title", () => {
    expect(press([toggle("t", bullets("a", "b"))], "a", "up")).toBe("-[a] T:t{-[b]} | a");
  });

  test("blocks leave a column above or below the layout", () => {
    expect(press([columns([paragraph("l")], [paragraph("r1"), paragraph("r2")])], "r1", "up")).toBe("r1 C{l|r2} | r1");
    expect(press([columns([paragraph("l")], [paragraph("r1")]), code("z")], "l", "down")).toBe("C{_|r1} l `z` | l");
  });
});

describe("the text cursor while moving", () => {
  test("stays at the same letter", () => {
    const editor = headlessEditor(paragraph("ক"), bullets("লেখা", "b"));
    const cursor = textStart(editor.state.doc, "লেখা") + 2;
    const state = editor.state.apply(editor.state.tr.setSelection(TextSelection.create(editor.state.doc, cursor)));
    const change = moveBlocks(state, blockRange(state.doc, pickOf(state.doc, "লেখা"))!, "up")!;
    const next = state.apply(change.tr);
    expect(next.selection.$from.parent.textContent).toBe("লেখা");
    expect(next.selection.$from.parentOffset).toBe(2);
  });

  test("a cursor in another block is left alone", () => {
    const editor = headlessEditor(paragraph("a"), paragraph("b"), paragraph("c"));
    const state = editor.state.apply(editor.state.tr.setSelection(TextSelection.create(editor.state.doc, textStart(editor.state.doc, "a"))));
    const change = moveBlocks(state, blockRange(state.doc, pickOf(state.doc, "c"))!, "up")!;
    expect(state.apply(change.tr).selection.$from.parent.textContent).toBe("a");
  });
});
