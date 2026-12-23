import { describe, expect, test } from "bun:test";
import type { JSONContent } from "@tiptap/core";
import { blockRange } from "./block-range";
import { posBeside, relocateBlocks } from "./relocate-blocks";
import { bullets, callout, code, columns, docOf, draw, headlessEditor, heading, image, numbers, paragraph, pickOf, posOf, quote, sampleTable, textStart, todos, toggle } from "./sample-blocks";

function move(blocks: JSONContent[], [anchor, head]: [string, string], target: string, side: "before" | "after") {
  const editor = headlessEditor(...blocks);
  const { doc, tr } = editor.state;
  const placed = relocateBlocks(tr, blockRange(doc, pickOf(doc, anchor, head))!, posBeside(doc, posOf(doc, target), side));
  tr.doc.check();
  const picked = placed && blockRange(tr.doc, placed)!.nodes.map(draw).join(" ");
  return { page: draw(tr.doc), picked, changed: tr.docChanged };
}

describe("moving blocks to another place", () => {
  test("several blocks move together and stay picked", () => {
    const result = move([paragraph("a"), heading("b"), callout("c"), paragraph("d")], ["a", "b"], "d", "after");
    expect(result).toMatchObject({ page: "!c d a #b", picked: "a #b" });
  });

  for (const [name, block, first] of [
    ["table", sampleTable(), "h1"],
    ["code block", code("x = 1"), "x = 1"],
    ["toggle", toggle("t", paragraph("in")), "t"],
    ["quote", quote("q1", "q2"), "q1"],
  ] as const) {
    test(`a ${name} moves whole`, () => {
      const before = docOf(paragraph("a"), block);
      const editor = headlessEditor(paragraph("a"), block);
      const { doc, tr } = editor.state;
      relocateBlocks(tr, blockRange(doc, pickOf(doc, first))!, 0);
      expect(tr.doc.child(0).toJSON()).toEqual(before.child(1).toJSON());
      expect(tr.doc.childCount).toBe(2);
    });
  }

  test("an item goes into another list of the same kind", () => {
    expect(move([bullets("a", "b"), paragraph("p"), bullets("c", "d")], ["a", "a"], "c", "after")).toMatchObject({ page: "-[b] p -[c, a, d]", picked: "a" });
  });

  test("an item keeps its kind and its tick between items of another kind", () => {
    const ticked = todos("done");
    ticked.content![0].attrs = { checked: true };
    expect(move([ticked, numbers("1", "2", "3")], ["done", "done"], "2", "after")).toMatchObject({ page: "1[1, 2] x[✓done] 1[3]", picked: "✓done" });
  });

  test("the second half of a split numbered list goes on counting", () => {
    const editor = headlessEditor(numbers("1", "2", "3"), paragraph("p"));
    const { doc, tr } = editor.state;
    relocateBlocks(tr, blockRange(doc, pickOf(doc, "p"))!, posOf(doc, "3"));
    expect(draw(tr.doc)).toBe("1[1, 2] p 1[3]");
    expect(tr.doc.child(2).attrs.start).toBe(3);
  });

  test("an item dropped next to plain text gets its own list", () => {
    expect(move([bullets("a", "b"), paragraph("p"), paragraph("q")], ["b", "b"], "q", "before")).toMatchObject({ page: "-[a] p -[b] q", picked: "b" });
  });

  test("a moved item joins the list it lands beside", () => {
    expect(move([paragraph("p"), bullets("a", "b"), paragraph("q"), bullets("c")], ["c", "c"], "q", "before")).toMatchObject({ page: "p -[a, b, c] q", picked: "c" });
  });

  test("taking away what was between two lists of one kind joins them", () => {
    expect(move([paragraph("top"), bullets("a"), paragraph("p"), bullets("b")], ["p", "p"], "top", "before").page).toBe("p top -[a, b]");
  });

  test("the last item leaves no empty list behind", () => {
    expect(move([bullets(["a", bullets("a1")]), paragraph("p")], ["a1", "a1"], "p", "after").page).toBe("-[a] p -[a1]");
  });

  test("a column and a toggle that lose their only block keep an empty line", () => {
    expect(move([columns([paragraph("l")], [paragraph("r")]), paragraph("p")], ["l", "l"], "p", "after").page).toBe("C{_|r} p l");
    expect(move([toggle("t", paragraph("x")), paragraph("p")], ["x", "x"], "p", "before").page).toBe("T:t{_} x p");
  });

  test("blocks go into a column, a toggle and under an item", () => {
    expect(move([paragraph("p"), columns([paragraph("l")], [paragraph("r")])], ["p", "p"], "r", "after").page).toBe("C{l|r p}");
    expect(move([sampleTable(), toggle("t", paragraph("x"))], ["h1", "h1"], "x", "before").page).toBe("T:t{table(h1h2abcd) x}");
    expect(move([bullets("a", ["b", bullets("b1")])], ["a", "a"], "b1", "after").page).toBe("-[b{-[b1, a]}]");
  });

  test("moving onto itself or into itself changes nothing", () => {
    const blocks = [paragraph("p"), toggle("t", paragraph("x"))];
    expect(move(blocks, ["t", "t"], "x", "after")).toMatchObject({ picked: null, changed: false });
    expect(move(blocks, ["t", "t"], "t", "before").changed).toBe(false);
    expect(move(blocks, ["t", "t"], "p", "after").changed).toBe(false);
  });

  test("a column layout inside a toggle is refused and the page stays as it was", () => {
    const editor = headlessEditor(columns([paragraph("l")], [paragraph("r")]), toggle("t", paragraph("x")));
    const { doc, tr } = editor.state;
    expect(relocateBlocks(tr, blockRange(doc, pickOf(doc, "l", "r"))!, posOf(doc, "x"))).toBeNull();
    expect(tr.docChanged).toBe(false);
  });

  test("a place inside text, a quote or a cell is refused", () => {
    const editor = headlessEditor(paragraph("p"), quote("q"), sampleTable());
    const { doc, tr } = editor.state;
    const range = blockRange(doc, pickOf(doc, "p"))!;
    for (const pos of [textStart(doc, "q"), textStart(doc, "q") - 1, textStart(doc, "a") - 1]) {
      expect(relocateBlocks(tr, range, pos)).toBeNull();
    }
    expect(tr.docChanged).toBe(false);
  });

  test("pictures and Bangla text survive", () => {
    const result = move([image("ছবি.png"), paragraph("আমি বাংলায় গান গাই"), paragraph("z")], ["আমি বাংলায় গান গাই", "আমি বাংলায় গান গাই"], "z", "after");
    expect(result.page).toBe("image:ছবি.png z আমি বাংলায় গান গাই");
  });
});
