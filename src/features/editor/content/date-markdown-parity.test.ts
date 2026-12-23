import { describe, expect, test } from "bun:test";
import { headlessEditor } from "../table/headless-editor";
import { MarkdownManager } from "@tiptap/markdown";
import { buildExtensions } from "../editor-extensions";
import { findDateRanges } from "../date-chip/date-ranges";

const manager = new MarkdownManager({ extensions: buildExtensions(() => {}) });

const written = [
  "Due @2026-12-30",
  "- [ ] Pay rent @2026-12-30",
  "## Launch @2027-01-02",
  "**@2026-12-30** and (@2026-12-31), বিল দিন @2026-12-24",
  "`@2026-12-30`",
  "| a                |\n| ---------------- |\n| @2026-12-30      |",
];

describe("dates stay plain text in markdown", () => {
  for (const markdown of written) {
    test(markdown, () => {
      const once = manager.serialize(manager.parse(markdown)).trim();
      expect(once.replace(/ +/g, " ").replace(/-+/g, "-")).toBe(markdown.replace(/ +/g, " ").replace(/-+/g, "-"));
    });
  }

  test("copy and export of the editor keep the text of a chip", () => {
    const editor = headlessEditor();
    editor.commands.setContent("- [ ] Pay rent @2026-12-30", { contentType: "markdown" });
    expect(findDateRanges(editor.state.doc)).toHaveLength(1);
    expect(editor.getMarkdown().trim()).toBe("- [ ] Pay rent @2026-12-30");
  });
});
