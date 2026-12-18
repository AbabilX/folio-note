import { describe, expect, test } from "bun:test";
import { formatSize, iconForKind, kindFromName } from "./file-info";

describe("kindFromName", () => {
  test("knows images, pdfs and sheets", () => {
    expect(kindFromName("photo.JPG")).toBe("image");
    expect(kindFromName("paper.pdf")).toBe("pdf");
    expect(kindFromName("budget.xlsx")).toBe("sheet");
    expect(kindFromName("data.csv")).toBe("sheet");
    expect(kindFromName("old.xls")).toBe("sheet");
    expect(kindFromName("calc.ods")).toBe("sheet");
  });

  test("anything else is other", () => {
    expect(kindFromName("notes.txt")).toBe("other");
    expect(kindFromName("README")).toBe("other");
  });
});

describe("iconForKind", () => {
  test("each kind has its own icon", () => {
    const icons = new Set(["image", "pdf", "sheet", "other"].map((kind) => iconForKind(kind as never)));
    expect(icons.size).toBe(4);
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
