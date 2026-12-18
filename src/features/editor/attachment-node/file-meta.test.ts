import { describe, expect, test } from "bun:test";
import { formatFileSize, kindIcon, kindLabel } from "./file-meta";

describe("formatFileSize", () => {
  test("bytes", () => expect(formatFileSize(512)).toBe("512 B"));
  test("zero", () => expect(formatFileSize(0)).toBe("0 B"));
  test("kilobytes", () => expect(formatFileSize(1536)).toBe("1.5 KB"));
  test("megabytes", () => expect(formatFileSize(5 * 1024 * 1024)).toBe("5 MB"));
  test("gigabytes", () => expect(formatFileSize(2.25 * 1024 ** 3)).toBe("2.3 GB"));
  test("bad input", () => expect(formatFileSize(-1)).toBe("0 B"));
});

describe("kindIcon", () => {
  test("each kind has its own icon", () => {
    expect(kindIcon("pdf")).toBe("📕");
    expect(kindIcon("sheet")).toBe("📊");
    expect(kindIcon("image")).toBe("🖼️");
    expect(kindIcon("other")).toBe("📄");
  });
});

describe("kindLabel", () => {
  test("labels", () => {
    expect(kindLabel("pdf")).toBe("PDF");
    expect(kindLabel("sheet")).toBe("Spreadsheet");
    expect(kindLabel("other")).toBe("File");
  });
});
