import { describe, expect, test } from "bun:test";
import { getSchema } from "@tiptap/core";
import { Node as ProseMirrorNode } from "@tiptap/pm/model";
import StarterKit from "@tiptap/starter-kit";
import { ColumnNode, ColumnsNode, FolioDocument } from "../columns/columns-schema";
import { blockAt } from "./hovered-block";

const schema = getSchema([StarterKit.configure({ document: false }), FolioDocument, ColumnsNode, ColumnNode]);
const paragraph = (text: string) => ({ type: "paragraph", content: [{ type: "text", text }] });
const doc = ProseMirrorNode.fromJSON(schema, {
  type: "doc",
  content: [
    paragraph("one"),
    { type: "bulletList", content: [{ type: "listItem", content: [paragraph("item")] }] },
    { type: "columns", content: [{ type: "column", content: [paragraph("left")] }, { type: "column", content: [paragraph("right")] }] },
  ],
});

describe("blockAt", () => {
  test("text inside a paragraph picks that paragraph", () => {
    expect(blockAt(doc, 2)).toMatchObject({ pos: 0, node: { type: { name: "paragraph" } } });
  });

  test("text inside a list picks the whole list", () => {
    expect(blockAt(doc, 9)?.node.type.name).toBe("bulletList");
  });

  test("text inside a column picks the block in that column", () => {
    const leftText = 5 + doc.child(1).nodeSize + 4;
    const found = blockAt(doc, leftText);
    expect(found?.node.textContent).toBe("left");
    expect(doc.nodeAt(found!.pos)?.textContent).toBe("left");
  });

  test("a position between blocks picks the next block", () => {
    expect(blockAt(doc, 5)?.node.type.name).toBe("bulletList");
  });
});
