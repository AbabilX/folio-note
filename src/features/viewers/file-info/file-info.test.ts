import { describe, expect, test } from "bun:test";
import { formatSize, iconForKind, kindFromName, resolveAttachmentKind } from "./file-info";

describe("kindFromName", () => {
  test("knows images, pdfs, sheets and docx", () => {
    expect(kindFromName("photo.JPG")).toBe("image");
    expect(kindFromName("paper.pdf")).toBe("pdf");
    expect(kindFromName("budget.xlsx")).toBe("sheet");
    expect(kindFromName("data.csv")).toBe("sheet");
    expect(kindFromName("old.xls")).toBe("sheet");
    expect(kindFromName("calc.ods")).toBe("sheet");
    expect(kindFromName("Assignment Cover Template.docx")).toBe("doc");
    expect(kindFromName("REPORT.DOCX")).toBe("doc");
  });

  test("anything else is other", () => {
    expect(kindFromName("legacy.doc")).toBe("other");
    expect(kindFromName("notes.txt")).toBe("other");
    expect(kindFromName("README")).toBe("other");
  });
});

describe("resolveAttachmentKind", () => {
  test("upgrades stale other kinds using filename", () => {
    expect(resolveAttachmentKind("other", "Assignment Cover Template.docx")).toBe("doc");
    expect(resolveAttachmentKind("other", "notes.txt")).toBe("other");
    expect(resolveAttachmentKind("pdf", "report.docx")).toBe("pdf");
  });
});

describe("iconForKind", () => {
  test("each kind has its own icon", () => {
    const icons = new Set(["image", "pdf", "sheet", "doc", "other"].map((kind) => iconForKind(kind as never)));
    expect(icons.size).toBe(5);
  });
});

describe("formatSize", () => {
  test("bytes, kilobytes, megabytes", () => {
    expect(formatSize(0)).toBe("0 B");
    expect(formatSize(512)).toBe("512 B");
    expect(formatSize(1536)).toBe("1.5 KB");
    expect(formatSize(1024 * 1024 * 3)).toBe("3 MB");
    expect(formatSize(1024 * 1024 * 1024 * 1.25)).toBe("1.25 GB");
  });
});
