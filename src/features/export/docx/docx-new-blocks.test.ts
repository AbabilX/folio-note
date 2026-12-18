import { describe, expect, test } from "bun:test";
import { docxParts, paragraph, text } from "./docx-test-helpers";

describe("docx new blocks", () => {
  test("a toggle exports open: summary in bold, then its content", async () => {
    const { body } = await docxParts([
      { type: "details", content: [{ type: "detailsSummary", content: [text("Plan")] }, paragraph(text("hidden part"))] },
    ]);
    expect(body).toContain(">Plan<");
    expect(body).toContain("<w:b/>");
    expect(body).toContain("hidden part");
  });

  test("math exports its source", async () => {
    const { body } = await docxParts([
      paragraph(text("Area "), { type: "mathInline", attrs: { latex: "\\pi r^2" } }),
      { type: "mathBlock", attrs: { latex: "E = mc^2" } },
    ]);
    expect(body).toContain("\\pi r^2");
    expect(body).toContain("E = mc^2");
  });

  test("columns export one after another", async () => {
    const column = (value: string) => ({ type: "column", content: [paragraph(text(value))] });
    const { body } = await docxParts([{ type: "columns", content: [column("left"), column("right")] }]);
    expect(body.indexOf("left")).toBeLessThan(body.indexOf("right"));
  });

  test("text and background colours are applied", async () => {
    const { body } = await docxParts([
      paragraph(
        text("red", [{ type: "textColor", attrs: { color: "red" } }]),
        text("green", [{ type: "highlight", attrs: { color: "green" } }]),
        text("evil", [{ type: "textColor", attrs: { color: "#fff;x" } }]),
      ),
    ]);
    expect(body).toContain('<w:color w:val="D44C47"/>');
    expect(body).toContain('<w:highlight w:val="green"/>');
    expect(body).not.toContain("#fff");
  });
});
