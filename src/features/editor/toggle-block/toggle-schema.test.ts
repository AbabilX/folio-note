import { describe, expect, test } from "bun:test";
import { MarkdownManager } from "@tiptap/markdown";
import StarterKit from "@tiptap/starter-kit";
import { ToggleNode, ToggleSummaryNode } from "./toggle-schema";

const manager = new MarkdownManager({ extensions: [StarterKit, ToggleNode, ToggleSummaryNode] });

describe("toggle block markdown", () => {
  test("parses a toggle with nested blocks", () => {
    const doc = manager.parse("<details><summary>Plan</summary>\n\nFirst\n\n- a\n- b\n\n</details>");
    const toggle = doc.content?.[0];
    expect(toggle?.type).toBe("details");
    expect(toggle?.content?.[0]).toEqual({ type: "detailsSummary", content: [{ type: "text", text: "Plan" }] });
    expect(toggle?.content?.map((part) => part.type)).toEqual(["detailsSummary", "paragraph", "bulletList"]);
  });

  test("round trips unchanged", () => {
    const markdown = "<details><summary>Plan &amp; more</summary>\n\nFirst **bold**\n\n- a\n- b\n\n</details>\n\nAfter";
    expect(manager.serialize(manager.parse(markdown)).trim()).toBe(markdown);
  });

  test("nested toggles round trip", () => {
    const markdown = "<details><summary>A</summary>\n\n<details><summary>B</summary>\n\ninside\n\n</details>\n\n</details>";
    expect(manager.serialize(manager.parse(markdown)).trim()).toBe(markdown);
  });
});
