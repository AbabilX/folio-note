import { describe, expect, test } from "bun:test";
import { importDoneText, importProgressFraction, importProgressText } from "./import-text";

const base = { space_id: 1, pages: 3, files: 1, links_resolved: 4, links_unresolved: 0, skipped: 0 };

describe("importDoneText", () => {
  test("counts pages, files and links", () => {
    expect(importDoneText(base)).toBe("Imported 3 pages and 1 file. 4 links connected");
  });

  test("mentions links left as text and skipped items", () => {
    const text = importDoneText({ ...base, pages: 1, files: 0, links_resolved: 1, links_unresolved: 2, skipped: 1 });
    expect(text).toBe("Imported 1 page and 0 files. 1 link connected, 2 left as text. 1 item skipped");
  });
});

describe("importProgressText", () => {
  test("shows done of total, or a plain label before the first step", () => {
    expect(importProgressText(null)).toBe("Importing…");
    expect(importProgressText({ done: 25, total: 100 })).toBe("Importing… 25 of 100");
  });
});

describe("importProgressFraction", () => {
  test("is the share done, and unknown before the first step", () => {
    expect(importProgressFraction(null)).toBeUndefined();
    expect(importProgressFraction({ done: 25, total: 100 })).toBe(0.25);
    expect(importProgressFraction({ done: 0, total: 0 })).toBeUndefined();
  });
});
