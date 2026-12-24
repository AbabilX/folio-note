import { describe, expect, test } from "bun:test";
import { getSchema } from "@tiptap/core";
import StarterKit from "@tiptap/starter-kit";
import { changeDecorations } from "./change-decorations";
import { versionDiff } from "./version-diff";

const schema = getSchema([StarterKit]);
const paragraph = (value: string) => ({ type: "paragraph", content: [{ type: "text", text: value }] });
const item = (value: string) => ({ type: "listItem", content: [paragraph(value)] });
const doc = (...content: object[]) => ({ type: "doc", content });

function decorate(before: object, after: object) {
  const diff = versionDiff(before, after);
  const node = schema.nodeFromJSON(diff.doc);
  const found = changeDecorations(node, diff.marks).find();
  return { node, found: found.map((one) => ({ from: one.from, to: one.to, type: (one as unknown as { type: { attrs?: { class?: string } } }).type })) };
}

describe("changeDecorations", () => {
  test("classes the block and underlines the new word", () => {
    const { node, found } = decorate(doc(paragraph("the quick fox")), doc(paragraph("the slow fox")));
    expect(found.filter((one) => one.type.attrs?.class === "vd-block vd-changed")).toHaveLength(1);
    const added = found.find((one) => one.type.attrs?.class === "vd-word-added")!;
    expect(node.textBetween(added.from, added.to)).toBe("slow");
    expect(found).toHaveLength(3);
  });

  test("finds a list item deep in the page", () => {
    const list = (...items: object[]) => ({ type: "bulletList", content: items });
    const { node, found } = decorate(doc(paragraph("top"), list(item("a"))), doc(paragraph("top"), list(item("a"), item("b"))));
    expect(found).toHaveLength(1);
    expect(node.nodeAt(found[0].from)!.textContent).toBe("b");
    expect(found[0].type.attrs?.class).toBe("vd-block vd-added");
  });

  test("a mark that no longer fits the shown page is skipped", () => {
    const node = schema.nodeFromJSON(doc(paragraph("a")));
    expect(changeDecorations(node, [{ path: [4, 1], kind: "added" }]).find()).toEqual([]);
  });
});
