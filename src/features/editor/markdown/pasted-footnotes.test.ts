import { describe, expect, test } from "bun:test";
import type { JSONContent } from "@tiptap/core";
import { headlessEditor } from "../table/headless-editor";
import { pastedMarkdown } from "./pasted-tasks";

function read(markdown: string): JSONContent[] {
  const editor = headlessEditor({ type: "paragraph" });
  editor.commands.setContent(pastedMarkdown(markdown), { contentType: "markdown" });
  return editor.getJSON().content!;
}

function textOf(node: JSONContent): string {
  return node.text ?? (node.content ?? []).map(textOf).join("");
}

const shape = (markdown: string) => read(markdown).map((node) => [node.type, textOf(node)]);

describe("pasted footnotes", () => {
  test("the note stays readable text and nothing becomes a link", () => {
    for (const note of ["note", "a longer note", "এটা একটা নোট।"]) {
      const blocks = read(`text[^1] more\n\n[^1]: ${note}`);
      expect(blocks.map(textOf)).toEqual(["text[^1] more", `[^1]: ${note}`]);
      expect(JSON.stringify(blocks)).not.toContain('"link"');
    }
  });

  test("a web address inside a note is still a link", () => {
    const [, note] = read("text[^a]\n\n[^a]: see [docs](https://example.com) **now**");
    expect(textOf(note)).toBe("[^a]: see docs now");
    expect(note.content!.some((part) => part.marks?.some((mark) => mark.type === "link" && mark.attrs?.href === "https://example.com"))).toBe(true);
  });

  test("several notes, a note over two lines, and what follows are all kept", () => {
    expect(shape("[^1]: one\n[^2]: two\n\nafter")).toEqual([["paragraph", "[^1]: one\n[^2]: two"], ["paragraph", "after"]]);
    expect(shape("[^1]: one\n    goes on\n\n# Next")).toEqual([["paragraph", "[^1]: one\ngoes on"], ["heading", "Next"]]);
    expect(shape("[^1]: one\n- item")).toEqual([["paragraph", "[^1]: one"], ["bulletList", "item"]]);
  });

  test("notes in quotes and lists are kept", () => {
    expect(shape("> [^1]: quoted")).toEqual([["blockquote", "[^1]: quoted"]]);
    expect(shape("- x\n\n  [^1]: listed")).toEqual([["bulletList", "x[^1]: listed"]]);
  });

  test("code and ordinary link definitions work as before", () => {
    expect(shape("```\n[^1]: code\n```")).toEqual([["codeBlock", "[^1]: code"]]);
    const [first, ...rest] = read("[site][s]\n\n[s]: https://example.com");
    expect([first.content![0].marks![0].attrs!.href, rest.length]).toEqual(["https://example.com", 0]);
  });
});
