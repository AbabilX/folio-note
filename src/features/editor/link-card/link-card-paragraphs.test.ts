import { describe, expect, test } from "bun:test";
import { getSchema, type JSONContent } from "@tiptap/core";
import StarterKit from "@tiptap/starter-kit";
import { findLinkCardParagraphs, selectionTouches } from "./link-card-paragraphs";

const schema = getSchema([StarterKit.configure({ link: { protocols: ["cairn"] } })]);

function link(text: string, href: string, extra: JSONContent["marks"] = []): JSONContent {
  return { type: "text", text, marks: [...extra, { type: "link", attrs: { href } }] };
}

function docOf(...blocks: JSONContent[]) {
  return schema.nodeFromJSON({ type: "doc", content: blocks });
}

function paragraph(...content: JSONContent[]): JSONContent {
  return { type: "paragraph", content };
}

describe("findLinkCardParagraphs", () => {
  test("a paragraph holding only a web link becomes a card", () => {
    const doc = docOf(paragraph(link("Docs", "https://example.com")));
    expect(findLinkCardParagraphs(doc)).toEqual([
      { from: 0, to: 6, info: { href: "https://example.com/", title: "Docs", domain: "example.com" } },
    ]);
  });

  test("spaces around the link are allowed", () => {
    const doc = docOf(paragraph({ type: "text", text: "  " }, link("Docs", "https://example.com"), { type: "text", text: " " }));
    expect(findLinkCardParagraphs(doc)).toHaveLength(1);
  });

  test("one link split by bold still counts as one link", () => {
    const doc = docOf(paragraph(link("Do", "https://example.com"), link("cs", "https://example.com", [{ type: "bold" }])));
    expect(findLinkCardParagraphs(doc)[0]?.info.title).toBe("Docs");
  });

  test("a link inside a sentence stays inline", () => {
    const doc = docOf(paragraph({ type: "text", text: "See " }, link("Docs", "https://example.com")));
    expect(findLinkCardParagraphs(doc)).toEqual([]);
  });

  test("two different links in one paragraph stay inline", () => {
    const doc = docOf(paragraph(link("A", "https://a.com"), link("B", "https://b.com")));
    expect(findLinkCardParagraphs(doc)).toEqual([]);
  });

  test("unsafe and page links never become cards", () => {
    const doc = docOf(paragraph(link("x", "javascript:alert(1)")), paragraph(link("Plan", "cairn://page/4")));
    expect(findLinkCardParagraphs(doc)).toEqual([]);
  });

  test("only top-level paragraphs become cards", () => {
    const doc = docOf({ type: "blockquote", content: [paragraph(link("Docs", "https://example.com"))] });
    expect(findLinkCardParagraphs(doc)).toEqual([]);
  });
});

describe("selectionTouches", () => {
  const range = { from: 10, to: 20 };

  test("a cursor inside the paragraph touches it", () => {
    expect(selectionTouches(range, 11, 11)).toBe(true);
    expect(selectionTouches(range, 19, 19)).toBe(true);
  });

  test("a cursor outside the paragraph does not", () => {
    expect(selectionTouches(range, 9, 9)).toBe(false);
    expect(selectionTouches(range, 21, 21)).toBe(false);
  });

  test("a selection across the paragraph touches it", () => {
    expect(selectionTouches(range, 2, 25)).toBe(true);
  });
});
