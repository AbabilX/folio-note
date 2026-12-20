import { describe, expect, test } from "bun:test";
import { exportDoneText, formatBytes, lastBackupText, restoreAskText } from "./backup-text";

describe("formatBytes", () => {
  test("picks a readable unit", () => {
    expect(formatBytes(0)).toBe("0 B");
    expect(formatBytes(900)).toBe("900 B");
    expect(formatBytes(1536)).toBe("1.5 KB");
    expect(formatBytes(5 * 1024 * 1024)).toBe("5.0 MB");
    expect(formatBytes(3 * 1024 * 1024 * 1024)).toBe("3.0 GB");
  });
});

describe("exportDoneText", () => {
  test("counts pages and files", () => {
    expect(exportDoneText({ path: "/a.zip", pages: 3, files: 1, attachments: 0, skipped: 0 })).toBe("Exported 3 pages and 1 file");
    expect(exportDoneText({ path: "/a.zip", pages: 1, files: 0, attachments: 0, skipped: 0 })).toBe("Exported 1 page and 0 files");
  });

  test("counts the pictures and files used inside pages as files too", () => {
    expect(exportDoneText({ path: "/a.zip", pages: 37, files: 1, attachments: 5, skipped: 0 })).toBe("Exported 37 pages and 6 files");
  });

  test("says when something could not be included", () => {
    expect(exportDoneText({ path: "/a.zip", pages: 2, files: 0, attachments: 0, skipped: 2 })).toBe("Exported 2 pages and 0 files. 2 items could not be included");
  });
});

describe("lastBackupText", () => {
  test("shows a date, or that there is none yet", () => {
    expect(lastBackupText(null)).toBe("No automatic backup yet.");
    expect(lastBackupText(1782039045)).toStartWith("Last automatic backup: ");
  });
});

describe("restoreAskText", () => {
  test("tells what will happen and mentions the safety copy", () => {
    const text = restoreAskText({ path: "/b.zip", files: 4, bytes: 2048 });
    expect(text).toContain("4 files");
    expect(text).toContain("2.0 KB");
    expect(text).toContain("safety backup");
  });
});
