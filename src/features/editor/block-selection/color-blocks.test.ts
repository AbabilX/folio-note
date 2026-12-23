import { describe, expect, test } from "bun:test";
import { blockRange } from "./block-range";
import { blocksColor, colorBlocks } from "./color-blocks";
import { bullets, code, headlessEditor, paragraph, pickOf, sampleTable, toggle } from "./sample-blocks";

const colored = (state: ReturnType<typeof headlessEditor>["state"]) => {
  const found: string[] = [];
  state.doc.descendants((node) => {
    const mark = node.marks.find((item) => item.type.name === "textColor" || item.type.name === "highlight");
    if (mark) found.push(`${node.text}:${mark.type.name}:${mark.attrs.color}`);
  });
  return found;
};

describe("colour for whole blocks", () => {
  test("colours every text in the picked blocks and nothing else", () => {
    const { state } = headlessEditor(paragraph("ক"), bullets("b"), paragraph("c"));
    const change = colorBlocks(state, blockRange(state.doc, pickOf(state.doc, "ক", "b"))!, "textColor", "red")!;
    expect(colored(state.apply(change.tr))).toEqual(["ক:textColor:red", "b:textColor:red"]);
  });

  test("a new colour replaces the old one and default takes it away", () => {
    let { state } = headlessEditor(paragraph("a"));
    const range = blockRange(state.doc, { anchor: 0, head: 0 })!;
    state = state.apply(colorBlocks(state, range, "highlight", "red")!.tr);
    state = state.apply(colorBlocks(state, range, "highlight", "blue")!.tr);
    expect(colored(state)).toEqual(["a:highlight:blue"]);
    expect(blocksColor(blockRange(state.doc, { anchor: 0, head: 0 })!, "highlight")).toBe("blue");
    state = state.apply(colorBlocks(state, range, "highlight", null)!.tr);
    expect(colored(state)).toEqual([]);
  });

  test("code and toggle titles keep their plain text", () => {
    const { state } = headlessEditor(code("x"), toggle("t", paragraph("in")), sampleTable());
    const change = colorBlocks(state, blockRange(state.doc, pickOf(state.doc, "x", "h1"))!, "textColor", "green")!;
    change.tr.doc.check();
    expect(colored(state.apply(change.tr))).toEqual(["in", "h1", "h2", "a", "b", "c", "d"].map((text) => `${text}:textColor:green`));
  });

  test("mixed colours show none as active, blocks without text cannot be coloured", () => {
    const { state } = headlessEditor(paragraph("a"), paragraph("b"), paragraph());
    const first = blockRange(state.doc, { anchor: 0, head: 0 })!;
    const next = state.apply(colorBlocks(state, first, "textColor", "red")!.tr);
    expect(blocksColor(blockRange(next.doc, { anchor: 0, head: 3 })!, "textColor")).toBeNull();
    expect(colorBlocks(state, blockRange(state.doc, { anchor: 6, head: 6 })!, "textColor", "red")).toBeNull();
  });
});
