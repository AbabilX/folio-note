import { describe, expect, test } from "bun:test";
import { MarkdownManager } from "@tiptap/markdown";
import StarterKit from "@tiptap/starter-kit";
import { findColumns } from "./columns-markdown";
import { ColumnNode, ColumnsNode, FolioDocument } from "./columns-schema";

const manager = new MarkdownManager({ extensions: [StarterKit.configure({ document: false }), FolioDocument, ColumnsNode, ColumnNode] });
const twoColumns = "::::columns\n:::column\nLeft **side**\n\n- a\n:::\n:::column\nRight\n:::\n::::";

describe("columns markdown", () => {
  test("finds each column body", () => {
    expect(findColumns(`${twoColumns}\n\nafter`)?.columns).toEqual(["Left **side**\n\n- a", "Right"]);
  });

  test("one column or an unclosed layout is plain text", () => {
    expect(findColumns("::::columns\n:::column\nx\n:::\n::::")).toBeUndefined();
    expect(findColumns("::::columns\n:::column\nx\n:::\n:::column\ny\n:::")).toBeUndefined();
  });

  test("a fence line inside a code block is ignored", () => {
    const source = "::::columns\n:::column\n```\n:::\n```\n:::\n:::column\ny\n:::\n::::";
    expect(findColumns(source)?.columns).toEqual(["```\n:::\n```", "y"]);
  });

  test("parses into columns with blocks", () => {
    const layout = manager.parse(twoColumns).content?.[0];
    expect(layout?.type).toBe("columns");
    expect(layout?.content?.map((column) => column.content?.map((block) => block.type))).toEqual([["paragraph", "bulletList"], ["paragraph"]]);
  });

  test("round trips unchanged", () => {
    expect(manager.serialize(manager.parse(`${twoColumns}\n\nafter`)).trim()).toBe(`${twoColumns}\n\nafter`);
  });
});
