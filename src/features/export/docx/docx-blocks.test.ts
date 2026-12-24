import { describe, expect, test } from "bun:test";
import { docxParts, paragraph, text } from "./docx-test-helpers";

const item = (value: string, extra: object = {}) => ({ type: "listItem", content: [paragraph(text(value))], ...extra });

describe("docx blocks", () => {
  test("headings use Word heading styles", async () => {
    const { body } = await docxParts([{ type: "heading", attrs: { level: 2 }, content: [text("Part")] }], "Title");
    expect(body).toContain('w:val="Heading2"');
    expect(body).toContain('w:val="Title"');
  });

  test("bullet and ordered lists use numbering, nested items go one level deeper", async () => {
    const nested = { type: "bulletList", content: [item("inner")] };
    const { body, numbering } = await docxParts([
      { type: "bulletList", content: [{ type: "listItem", content: [paragraph(text("outer")), nested] }] },
      { type: "orderedList", content: [item("first")] },
    ]);
    expect(body).toContain('<w:ilvl w:val="1"/>');
    expect(body).toContain("inner");
    expect(numbering).toContain("decimal");
    expect(numbering).toContain("bullet");
  });

  test("task items show a checkbox", async () => {
    const { body } = await docxParts([
      { type: "taskList", content: [
        { type: "taskItem", attrs: { checked: true }, content: [paragraph(text("done"))] },
        { type: "taskItem", attrs: { checked: false }, content: [paragraph(text("todo"))] },
      ] },
    ]);
    expect(body).toContain("☑ ");
    expect(body).toContain("☐ ");
  });

  test("blockquote, callout, code block and rule", async () => {
    const { body } = await docxParts([
      { type: "blockquote", content: [paragraph(text("quoted"))] },
      { type: "callout", content: [text("note")] },
      { type: "codeBlock", content: [text("let a = 1;\nlet b = 2;")] },
      { type: "horizontalRule" },
    ]);
    expect(body).toContain("quoted");
    expect(body).toContain(">💡 <");
    expect(body).toContain(">note<");
    expect(body).toContain("let b = 2;");
    expect(body).toContain("<w:pBdr>");
  });

  test("a callout keeps its own icon", async () => {
    const { body } = await docxParts([{ type: "callout", attrs: { icon: "🔥" }, content: [text("hot")] }]);
    expect(body).toContain(">🔥 <");
  });

  test("tables keep their cells", async () => {
    const cell = (type: string, value: string) => ({ type, content: [paragraph(text(value))] });
    const { body } = await docxParts([
      { type: "table", content: [
        { type: "tableRow", content: [cell("tableHeader", "Name"), cell("tableHeader", "নাম")] },
        { type: "tableRow", content: [cell("tableCell", "A"), cell("tableCell", "ক")] },
      ] },
    ]);
    expect(body).toContain("<w:tbl>");
    expect(body.match(/<w:tc>/g)?.length).toBe(4);
    expect(body).toContain("নাম");
  });

  test("unknown nodes still export their text", async () => {
    const { body } = await docxParts([paragraph({ type: "pageMention", attrs: { label: "Other page" } }), { type: "mystery", content: [paragraph(text("inside"))] }]);
    expect(body).toContain("Other page");
    expect(body).toContain("inside");
  });
});
