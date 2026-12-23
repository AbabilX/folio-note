import { describe, expect, test } from "bun:test";
import type { JSONContent } from "@tiptap/core";
import { blockRange, type BlockPick } from "./block-range";
import { extendPick, movePick, outerPick, pickAll, pickFromSelection } from "./navigate-blocks";
import { TextSelection } from "@tiptap/pm/state";
import { bullets, columns, docOf, draw, headlessEditor, image, paragraph, pickOf, posOf, sampleTable, selectCells, textStart, toggle } from "./sample-blocks";

const drawn = (doc: ReturnType<typeof docOf>, pick: BlockPick | null) => (pick ? blockRange(doc, pick)!.nodes.map(draw).join(" ") : "none");

function walk(blocks: JSONContent[], start: string, keys: string, isClosed?: (pos: number) => boolean) {
  const doc = docOf(...blocks);
  let pick: BlockPick = pickOf(doc, start);
  const seen = [];
  for (const key of keys) {
    const direction = key.toLowerCase() === "u" ? "up" : "down";
    const next = key === key.toUpperCase() ? extendPick(doc, pick, direction, isClosed) : movePick(doc, pick, direction, isClosed);
    pick = next ?? pick;
    seen.push(drawn(doc, pick));
  }
  return seen;
}

describe("arrow keys on picked blocks", () => {
  test("go through every block in reading order", () => {
    expect(walk([paragraph("a"), bullets(["b", bullets("b1")], "c"), image("i"), toggle("t", paragraph("x"))], "a", "dddddd")).toEqual(["b{-[b1]}", "b1", "c", "image:i", "T:t{x}", "x"]);
    expect(walk([columns([paragraph("l")], [paragraph("r")]), sampleTable()], "l", "ddu")).toEqual(["r", "table(h1h2abcd)", "r"]);
  });

  test("stop at the first and last block", () => {
    expect(walk([paragraph("a"), paragraph("b")], "a", "u")).toEqual(["a"]);
    expect(walk([paragraph("a"), paragraph("b")], "b", "d")).toEqual(["b"]);
  });

  test("skip what a closed toggle hides", () => {
    const blocks = [toggle("t", paragraph("x")), paragraph("z")];
    expect(walk(blocks, "t", "d", () => true)).toEqual(["z"]);
    expect(walk(blocks, "z", "u", () => true)).toEqual(["T:t{x}"]);
  });

  test("a longer pick falls back to one block beside it", () => {
    expect(walk([paragraph("a"), paragraph("b"), paragraph("c"), paragraph("d")], "b", "Dd")).toEqual(["b c", "d"]);
    expect(walk([paragraph("a"), paragraph("b"), paragraph("c")], "b", "Du")).toEqual(["b c", "a"]);
    expect(walk([paragraph("a"), paragraph("b")], "a", "Dd")).toEqual(["a b", "b"]);
  });
});

describe("Shift with the arrow keys", () => {
  test("grows and shrinks around the first block", () => {
    expect(walk([paragraph("a"), paragraph("b"), paragraph("c")], "b", "DUUUD")).toEqual(["b c", "b", "a b", "a b", "b"]);
  });

  test("stays inside a list until its end, then takes the whole list", () => {
    expect(walk([bullets("a", "b"), paragraph("p")], "a", "DDU")).toEqual(["a b", "-[a, b] p", "a"]);
  });

  test("a nested item grows into its parent", () => {
    expect(walk([bullets(["a", bullets("a1", "a2")], "b")], "a1", "UDD")).toEqual(["a{-[a1, a2]}", "a{-[a1, a2]} b", "a{-[a1, a2]} b"]);
  });

  test("grows over a toggle and a column layout as one", () => {
    expect(walk([toggle("t", paragraph("x")), paragraph("p")], "p", "U")).toEqual(["T:t{x} p"]);
    expect(walk([columns([paragraph("l")], [paragraph("r")]), paragraph("p")], "p", "U")).toEqual(["C{l|r} p"]);
    expect(walk([columns([paragraph("l")], [paragraph("r")]), paragraph("p")], "l", "DD")).toEqual(["C{l|r}", "C{l|r} p"]);
  });
});

describe("widening", () => {
  const doc = docOf(paragraph("p"), columns([toggle("t", bullets("a"))], [paragraph("r")]), bullets("end"));

  test("Escape goes out one level at a time", () => {
    const steps = [];
    for (let pick: BlockPick | null = pickOf(doc, "a"); pick; pick = outerPick(doc, pick)) steps.push(drawn(doc, pick));
    expect(steps).toEqual(["a", "T:t{-[a]}", "C{T:t{-[a]}|r}"]);
  });

  test("everything on the page", () => {
    expect(drawn(doc, pickAll(doc))).toBe("p C{T:t{-[a]}|r} -[end]");
    expect(drawn(docOf(bullets("a", "b")), pickAll(docOf(bullets("a", "b"))))).toBe("-[a, b]");
  });
});

describe("the block of the text cursor", () => {
  test("a cursor, a text selection over blocks, and picked cells", () => {
    const editor = headlessEditor(paragraph("first"), paragraph("খ"), sampleTable());
    const { doc } = editor.state;
    editor.commands.setTextSelection(textStart(doc, "খ"));
    expect(drawn(doc, pickFromSelection(editor.state))).toBe("খ");
    const across = TextSelection.create(doc, textStart(doc, "খ") + 1, textStart(doc, "a"));
    expect(pickFromSelection(editor.state.apply(editor.state.tr.setSelection(across)))).toEqual({ anchor: posOf(doc, "খ"), head: posOf(doc, "a") });
    selectCells(editor, "a", "d");
    expect(drawn(doc, pickFromSelection(editor.state))).toBe("table(h1h2abcd)");
  });

  test("a picked picture gives the picture, not the block after it", () => {
    const editor = headlessEditor(paragraph("a"), image("i"), paragraph("b"));
    editor.commands.setNodeSelection(3);
    expect(drawn(editor.state.doc, pickFromSelection(editor.state))).toBe("image:i");
  });

  test("an empty page has its one empty line", () => {
    const editor = headlessEditor(paragraph());
    expect(drawn(editor.state.doc, pickFromSelection(editor.state))).toBe("_");
  });
});
