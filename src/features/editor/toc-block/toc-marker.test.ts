import { describe, expect, test } from "bun:test";
import { MarkdownManager } from "@tiptap/markdown";
import StarterKit from "@tiptap/starter-kit";
import { TOC_MARKER, isTocMarkerText, tocParagraph } from "./toc-marker";

const manager = new MarkdownManager({ extensions: [StarterKit] });

describe("isTocMarkerText", () => {
  test("accepts the marker, ignoring spaces and case", () => {
    expect(isTocMarkerText("[[toc]]")).toBe(true);
    expect(isTocMarkerText("  [[TOC]] ")).toBe(true);
  });

  test("rejects other text", () => {
    expect(isTocMarkerText("see [[toc]] below")).toBe(false);
    expect(isTocMarkerText("[toc]")).toBe(false);
    expect(isTocMarkerText("")).toBe(false);
  });
});

describe("table of contents markdown", () => {
  test("the marker paragraph survives a markdown round trip unchanged", () => {
    const doc = { type: "doc", content: [tocParagraph()] };
    const markdown = manager.serialize(doc);
    expect(manager.parse(markdown)).toEqual(doc);
    expect(manager.serialize(manager.parse(markdown))).toBe(markdown);
  });

  test("plain and escaped markers both parse into the marker paragraph", () => {
    for (const markdown of [TOC_MARKER, "\\[\\[toc\\]\\]"]) {
      expect(manager.parse(markdown)).toEqual({ type: "doc", content: [tocParagraph()] });
    }
  });

  test("headings around the marker stay put", () => {
    const markdown = `# Intro\n\n${TOC_MARKER}\n\n## Part two`;
    const doc = manager.parse(markdown);
    expect(doc.content?.map((block) => block.type)).toEqual(["heading", "paragraph", "heading"]);
    expect(manager.parse(manager.serialize(doc))).toEqual(doc);
  });
});
