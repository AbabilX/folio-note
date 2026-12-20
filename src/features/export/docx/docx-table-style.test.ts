import { describe, expect, test } from "bun:test";
import { cellFillHex } from "./docx-colors";
import { docxParts, paragraph, text } from "./docx-test-helpers";

const cell = (type: string, value: string, attrs: Record<string, unknown> = {}) => ({ type, attrs, content: [paragraph(text(value))] });

describe("Word table styling", () => {
  test("cell background colours become cell shading", async () => {
    const { body } = await docxParts([
      { type: "table", content: [{ type: "tableRow", content: [cell("tableCell", "p", { background: "purple" }), cell("tableCell", "y", { background: "yellow" })] }] },
    ]);
    expect(body).toContain(`w:fill="${cellFillHex("purple")}"`);
    expect(body).toContain(`w:fill="${cellFillHex("yellow")}"`);
  });

  test("cell alignment carries to the cell's paragraphs", async () => {
    const { body } = await docxParts([
      { type: "table", content: [{ type: "tableRow", content: [cell("tableCell", "mid", { align: "center" }), cell("tableCell", "end", { align: "right" })] }] },
    ]);
    expect(body).toContain('<w:jc w:val="center"/>');
    expect(body).toContain('<w:jc w:val="right"/>');
  });

  test("the header row repeats on every page", async () => {
    const { body } = await docxParts([
      { type: "table", content: [{ type: "tableRow", content: [cell("tableHeader", "H")] }, { type: "tableRow", content: [cell("tableCell", "x")] }] },
    ]);
    expect(body).toContain("<w:tblHeader/>");
  });

  test("a light fill is used so black text stays readable, unknown colours give none", () => {
    expect(cellFillHex("green")).toMatch(/^[0-9A-F]{6}$/);
    expect(parseInt(cellFillHex("green")!.slice(2, 4), 16)).toBeGreaterThan(180);
    expect(cellFillHex("nope")).toBeUndefined();
  });
});
