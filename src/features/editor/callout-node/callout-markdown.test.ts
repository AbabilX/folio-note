import { describe, expect, test } from "bun:test";
import { headlessEditor } from "../table/headless-editor";
import { CALLOUT_LOOKS } from "./callout-looks";

function read(markdown: string) {
  const editor = headlessEditor();
  editor.commands.setContent(markdown, { contentType: "markdown" });
  return editor;
}

describe("callouts in the editor's markdown", () => {
  for (const look of CALLOUT_LOOKS) {
    test(`${look.name} is read and written back`, () => {
      const editor = read(`> ${look.icon} হ্যালো **you**`);
      const [first] = editor.getJSON().content!;
      expect(first.type).toBe("callout");
      expect(first.attrs).toEqual({ icon: look.icon });
      expect(editor.getMarkdown().trim()).toBe(`> ${look.icon} হ্যালো **you**`);
    });
  }

  test("the variation selector may be missing", () => {
    expect(read("> ⚠ care").getJSON().content![0].attrs).toEqual({ icon: "⚠️" });
  });

  test("another emoji stays a quote", () => {
    expect(read("> 🎉 party").getJSON().content![0].type).toBe("blockquote");
    expect(read("> plain").getJSON().content![0].type).toBe("blockquote");
  });

  test("later quoted blocks stay a quote below the callout", () => {
    const types = read("> ✅ done\n>\n> more").getJSON().content!.map((node) => node.type);
    expect(types.slice(0, 2)).toEqual(["callout", "blockquote"]);
  });

  test("a line break stays inside the callout when written", () => {
    const editor = headlessEditor({ type: "callout", content: [{ type: "text", text: "a" }, { type: "hardBreak" }, { type: "text", text: "b" }] });
    const again = read(editor.getMarkdown());
    expect(again.getJSON().content!.map((node) => node.type)).toEqual(["callout"]);
  });

  test("an old callout without an icon is a tip", () => {
    const editor = headlessEditor({ type: "callout", content: [{ type: "text", text: "old" }] });
    expect(editor.getJSON().content![0].attrs).toEqual({ icon: "💡" });
  });
});
