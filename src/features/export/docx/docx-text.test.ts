import { describe, expect, test } from "bun:test";
import { docxParts, paragraph, text } from "./docx-test-helpers";

describe("docx text", () => {
  test("keeps Bangla text and uses a Bangla font for complex script", async () => {
    const { body, styles } = await docxParts([paragraph(text("আমার সোনার বাংলা"))], "নোট");
    expect(body).toContain("আমার সোনার বাংলা");
    expect(body).toContain("নোট");
    expect(styles).toContain('w:cs="Noto Sans Bengali"');
  });

  test("maps marks to run formatting", async () => {
    const { body } = await docxParts([
      paragraph(
        text("bold", [{ type: "bold" }]),
        text("italic", [{ type: "italic" }]),
        text("gone", [{ type: "strike" }]),
        text("code", [{ type: "code" }]),
      ),
    ]);
    expect(body).toContain("<w:b/>");
    expect(body).toContain("<w:i/>");
    expect(body).toContain("<w:strike/>");
    expect(body).toContain('w:ascii="Menlo"');
  });

  test("web links become hyperlinks, other schemes stay plain text", async () => {
    const { body, links } = await docxParts([
      paragraph(
        text("site", [{ type: "link", attrs: { href: "https://example.com" } }]),
        text("page", [{ type: "link", attrs: { href: "folio://page/4" } }]),
        text("bad", [{ type: "link", attrs: { href: "javascript:alert(1)" } }]),
      ),
    ]);
    expect(body).toContain("<w:hyperlink");
    expect(links).toContain("https://example.com");
    expect(links).not.toContain("folio://");
    expect(links).not.toContain("javascript:");
    expect(body).toContain("page");
    expect(body).toContain("bad");
  });

  test("hard breaks become line breaks", async () => {
    const { body } = await docxParts([paragraph(text("one"), { type: "hardBreak" }, text("two"))]);
    expect(body).toContain("<w:br/>");
  });
});
