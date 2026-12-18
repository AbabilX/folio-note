import { describe, expect, test } from "bun:test";
import { getSchema } from "@tiptap/core";
import StarterKit from "@tiptap/starter-kit";
import { findMatches } from "./find-matches";
import { readTextBlocks } from "./text-blocks";

const schema = getSchema([StarterKit]);

function docFrom(json: unknown) {
  return schema.nodeFromJSON(json);
}

describe("readTextBlocks", () => {
  test("joins text across marks so positions line up with the document", () => {
    const doc = docFrom({
      type: "doc",
      content: [
        { type: "paragraph", content: [{ type: "text", text: "Hello " }, { type: "text", text: "world", marks: [{ type: "bold" }] }] },
      ],
    });
    const blocks = readTextBlocks(doc);
    expect(blocks).toEqual([{ text: "Hello world", start: 1 }]);
    const [match] = findMatches(blocks, "o w", false);
    expect(doc.textBetween(match.from, match.to)).toBe("o w");
  });

  test("an inline node takes one place and never matches", () => {
    const doc = docFrom({
      type: "doc",
      content: [{ type: "paragraph", content: [{ type: "text", text: "ab" }, { type: "hardBreak" }, { type: "text", text: "cd" }] }],
    });
    const blocks = readTextBlocks(doc);
    expect(blocks[0].text.length).toBe(5);
    const [match] = findMatches(blocks, "cd", false);
    expect(doc.textBetween(match.from, match.to)).toBe("cd");
    expect(findMatches(blocks, "bc", false)).toEqual([]);
  });

  test("reads nested blocks like list items and headings", () => {
    const doc = docFrom({
      type: "doc",
      content: [
        { type: "heading", attrs: { level: 1 }, content: [{ type: "text", text: "শিরোনাম" }] },
        { type: "bulletList", content: [{ type: "listItem", content: [{ type: "paragraph", content: [{ type: "text", text: "item শিরোনাম" }] }] }] },
      ],
    });
    const matches = findMatches(readTextBlocks(doc), "শিরোনাম", false);
    expect(matches.length).toBe(2);
    expect(matches.map((match) => doc.textBetween(match.from, match.to))).toEqual(["শিরোনাম", "শিরোনাম"]);
  });
});
