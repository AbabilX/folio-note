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

  const twoColumns = (header: Record<string, unknown>, body: Record<string, unknown>[]) =>
    headlessEditor({
      type: "table",
      content: [
        { type: "tableRow", content: [styledCell("a", "tableHeader", {}), styledCell("b", "tableHeader", header)] },
        ...body.map((attrs, index) => ({ type: "tableRow", content: [styledCell(`${index}`, "tableCell", {}), styledCell(`v${index}`, "tableCell", attrs)] })),
      ],
    });
  const separator = (editor: ReturnType<typeof headlessEditor>) => markdownOf(editor).split("\n")[1];

  test("a column takes its alignment from its header cell first", () => {
    expect(separator(twoColumns({ align: "center" }, [{ align: "right" }, { align: "right" }]))).toBe("| --- | :---: |");
  });

  test("without a header alignment the majority of the column wins", () => {
    expect(separator(twoColumns({}, [{ align: "right" }, { align: "right" }, {}]))).toBe("| --- | ---: |");
    expect(separator(twoColumns({}, [{ align: "right" }]))).toBe("| --- | ---: |");
  });

  test("one odd cell does not decide the column, and a tie means no alignment", () => {
    expect(separator(twoColumns({}, [{}, { align: "right" }, {}, { align: "center" }]))).toBe("| --- | --- |");
    expect(separator(twoColumns({}, [{ align: "right" }, { align: "center" }]))).toBe("| --- | --- |");
  });
});
