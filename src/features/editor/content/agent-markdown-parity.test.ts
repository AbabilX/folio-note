import { describe, expect, test } from "bun:test";
import { getSchema } from "@tiptap/core";
import { Node } from "@tiptap/pm/model";
import { MarkdownManager } from "@tiptap/markdown";
import { buildExtensions } from "../editor-extensions";

const extensions = buildExtensions(() => {});
const manager = new MarkdownManager({ extensions });
const schema = getSchema(extensions);

function readAsEditor(markdown: string) {
  return Node.fromJSON(schema, manager.parse(markdown)).toJSON();
}

function paragraph(text: string) {
  return { type: "doc", content: [{ type: "paragraph", content: [{ type: "text", text }] }] };
}

const escapedTextAndWhatTheEditorShows: Array<[string, string]> = [
  ["\\# not a heading", "# not a heading"],
  ["\\- not a list", "- not a list"],
  ["1\\. not ordered", "1. not ordered"],
  ["\\> not a quote", "> not a quote"],
  ["money \\$5 or \\$10", "money $5 or $10"],
  ["pipe \\| here", "pipe | here"],
  ["\\<div>raw\\</div>", "<div>raw</div>"],
];

const agentWritesAndPlainMarkdown: Array<[string, string]> = [
  ["[https\\://example.org/path](https://example.org/path)", "[https://example.org/path](https://example.org/path)"],
  ["[www\\.example.net](http://www.example.net)", "[www.example.net](http://www.example.net)"],
  ["line one\\\nline two", "line one  \nline two"],
  ["**_both_**", "***both***"],
  ["| a | b |\n| --- | --- |\n| 1 | 2 |", "| a   | b   |\n| --- | --- |\n| 1   | 2   |"],
];

describe("markdown written by the agent converter reads the same in the editor", () => {
  for (const [written, shown] of escapedTextAndWhatTheEditorShows) {
    test(written, () => {
      expect(readAsEditor(written)).toEqual(paragraph(shown));
    });
  }

  for (const [written, plain] of agentWritesAndPlainMarkdown) {
    test(written, () => {
      expect(readAsEditor(written)).toEqual(readAsEditor(plain));
    });
  }

  test("a longer fence around an inner fence keeps the code block whole", () => {
    const doc = readAsEditor("````md\n```\ninner fence\n```\n````");
    expect(doc.content).toEqual([
      { type: "codeBlock", attrs: { language: "md" }, content: [{ type: "text", text: "```\ninner fence\n```" }] },
    ]);
  });
});
