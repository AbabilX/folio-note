import { describe, expect, test } from "bun:test";
import { headlessEditor, paragraph } from "./headless-editor";

const markdownOf = (editor: ReturnType<typeof headlessEditor>) => editor.getMarkdown().trim().replace(/ {2,}/g, " ");

const styledCell = (text: string, type: string, attrs: Record<string, unknown>) => ({ type, attrs, content: [paragraph(text)] });

describe("table markdown", () => {
  test("styles markdown cannot hold are left out, the same way the Rust writer does", () => {
    const rows = [
      { type: "tableRow", content: [styledCell("x", "tableHeader", { background: "blue", colwidth: [240] }), styledCell("h", "tableHeader", {})] },
      { type: "tableRow", content: [styledCell("y", "tableHeader", { background: "red" }), styledCell("z", "tableCell", {})] },
    ];
    const editor = headlessEditor({ type: "table", content: rows });
    expect(markdownOf(editor)).toBe("| x | h |\n| --- | --- |\n| y | z |");
  });

  test("a column takes its alignment from the first aligned cell", () => {
    const rows = [
      { type: "tableRow", content: [styledCell("a", "tableHeader", {}), styledCell("b", "tableHeader", {})] },
      { type: "tableRow", content: [styledCell("1", "tableCell", {}), styledCell("2", "tableCell", { align: "right" })] },
    ];
    const editor = headlessEditor({ type: "table", content: rows });
    expect(markdownOf(editor)).toBe("| a | b |\n| --- | ---: |\n| 1 | 2 |");
  });
});
