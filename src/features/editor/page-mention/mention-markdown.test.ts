import { describe, expect, test } from "bun:test";
import { MarkdownManager } from "@tiptap/markdown";
import StarterKit from "@tiptap/starter-kit";
import type { TreeNode } from "../../../lib/types";
import { mentionNodes } from "./insert-mention";

const manager = new MarkdownManager({
  extensions: [StarterKit.configure({ link: { openOnClick: false, autolink: true, protocols: ["folio"] } })],
});

describe("page mention markdown", () => {
  test("a page link parses into a link mark with the folio href", () => {
    const doc = manager.parse("See [Project plan](folio://page/42) now");
    const mention = doc.content?.[0]?.content?.find((part) => part.marks?.length);
    expect(mention?.text).toBe("Project plan");
    expect(mention?.marks?.[0]).toMatchObject({ type: "link", attrs: { href: "folio://page/42" } });
  });

  test("a page link survives a markdown round trip unchanged", () => {
    const markdown = "See [Project plan](folio://page/42) now";
    expect(manager.serialize(manager.parse(markdown)).trim()).toBe(markdown);
  });

  test("a link made from [[Title]] saves as the same markdown as an @ mention", () => {
    const page = { id: 7, title: "Groceries" } as TreeNode;
    const doc = { type: "doc", content: [{ type: "paragraph", content: mentionNodes(page) }] };
    expect(manager.serialize(doc).trim()).toBe("[Groceries](folio://page/7)");
  });
});
