import { describe, expect, test } from "bun:test";
import { MarkdownManager } from "@tiptap/markdown";
import StarterKit from "@tiptap/starter-kit";

const manager = new MarkdownManager({
  extensions: [StarterKit.configure({ link: { openOnClick: false, autolink: true, protocols: ["cairn"] } })],
});

describe("page mention markdown", () => {
  test("a page link parses into a link mark with the cairn href", () => {
    const doc = manager.parse("See [Project plan](cairn://page/42) now");
    const mention = doc.content?.[0]?.content?.find((part) => part.marks?.length);
    expect(mention?.text).toBe("Project plan");
    expect(mention?.marks?.[0]).toMatchObject({ type: "link", attrs: { href: "cairn://page/42" } });
  });

  test("a page link survives a markdown round trip unchanged", () => {
    const markdown = "See [Project plan](cairn://page/42) now";
    expect(manager.serialize(manager.parse(markdown)).trim()).toBe(markdown);
  });
});
