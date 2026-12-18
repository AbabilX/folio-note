import { describe, expect, test } from "bun:test";
import { MarkdownManager } from "@tiptap/markdown";
import StarterKit from "@tiptap/starter-kit";
import { MathBlockNode, MathInlineNode } from "./math-schema";

const manager = new MarkdownManager({ extensions: [StarterKit, MathInlineNode, MathBlockNode] });

describe("math markdown", () => {
  test("inline math sits inside the paragraph", () => {
    const paragraph = manager.parse("Area is $\\pi r^2$ here").content?.[0];
    expect(paragraph?.content).toEqual([
      { type: "text", text: "Area is " },
      { type: "mathInline", attrs: { latex: "\\pi r^2" } },
      { type: "text", text: " here" },
    ]);
  });

  test("a $$ paragraph is a math block", () => {
    expect(manager.parse("$$\nE = mc^2\n$$").content?.[0]).toEqual({ type: "mathBlock", attrs: { latex: "E = mc^2" } });
  });

  test("both round trip", () => {
    const markdown = "Area is $\\pi r^2$ here\n\n$$\n\\int_0^1 x\\,dx\n$$";
    expect(manager.serialize(manager.parse(markdown)).trim()).toBe(markdown);
  });

  test("money stays text", () => {
    expect(manager.parse("costs $5 and $10").content?.[0]?.content).toEqual([{ type: "text", text: "costs $5 and $10" }]);
  });
});
