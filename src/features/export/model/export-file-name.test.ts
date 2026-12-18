import { describe, expect, test } from "bun:test";
import { exportFileName } from "./export-file-name";

describe("exportFileName", () => {
  test("adds the extension to the page title", () => {
    expect(exportFileName("Weekly plan", "docx")).toBe("Weekly plan.docx");
  });

  test("keeps Bangla titles", () => {
    expect(exportFileName("আমার নোট", "md")).toBe("আমার নোট.md");
  });

  test("strips path separators and reserved characters", () => {
    expect(exportFileName("../../etc/passwd", "md")).toBe("etc-passwd.md");
    expect(exportFileName('a\\b:c*d?"e<f>g|h', "md")).toBe("a-b-c-d-e-f-g-h.md");
  });

  test("strips control characters and leading dots", () => {
    expect(exportFileName("\u0000hi\nthere\u007f", "pdf")).toBe("hi there.pdf");
    expect(exportFileName("...hidden", "md")).toBe("hidden.md");
  });

  test("falls back to Untitled", () => {
    expect(exportFileName("", "md")).toBe("Untitled.md");
    expect(exportFileName(" / ", "md")).toBe("Untitled.md");
  });

  test("keeps long titles short", () => {
    expect(exportFileName("x".repeat(300), "md")).toBe(`${"x".repeat(120)}.md`);
  });
});
