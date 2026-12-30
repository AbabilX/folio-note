import { describe, expect, test } from "bun:test";
import { getSchema, type JSONContent } from "@tiptap/core";
import StarterKit from "@tiptap/starter-kit";
import { findMentionRanges, mentionRangeAround } from "./mention-ranges";

const schema = getSchema([StarterKit.configure({ link: { protocols: ["folio"] } })]);

function link(text: string, href: string, extra: JSONContent["marks"] = []): JSONContent {
  return { type: "text", text, marks: [...extra, { type: "link", attrs: { href } }] };
}

function docWith(content: JSONContent[]) {
  return schema.nodeFromJSON({ type: "doc", content: [{ type: "paragraph", content }] });
}

describe("findMentionRanges", () => {
  test("finds a page link and its id", () => {
    const doc = docWith([{ type: "text", text: "See " }, link("Plan", "folio://page/5")]);
    expect(findMentionRanges(doc)).toEqual([{ from: 5, to: 9, pageId: 5 }]);
  });

  test("finds another kind of link when it is told how to read it", () => {
    const doc = docWith([link("Plan", "folio://page/5"), link("Two", "folio://item/2")]);
    const itemOf = (href: string) => (href === "folio://item/2" ? 2 : null);
    expect(findMentionRanges(doc, itemOf)).toEqual([{ from: 5, to: 8, pageId: 2 }]);
  });

  test("joins pieces of one link that carry different marks", () => {
    const doc = docWith([link("Pl", "folio://page/5"), link("an", "folio://page/5", [{ type: "bold" }])]);
    expect(findMentionRanges(doc)).toEqual([{ from: 1, to: 5, pageId: 5 }]);
  });

  test("keeps two different page links apart", () => {
    const doc = docWith([link("A", "folio://page/1"), link("B", "folio://page/2")]);
    expect(findMentionRanges(doc).map((range) => range.pageId)).toEqual([1, 2]);
  });

  test("ignores web links and malformed folio links", () => {
    const doc = docWith([link("web", "https://example.com"), { type: "text", text: " " }, link("bad", "folio://page/0x1")]);
    expect(findMentionRanges(doc)).toEqual([]);
  });
});

describe("mentionRangeAround", () => {
  const ranges = [{ from: 5, to: 9, pageId: 5 }];

  test("finds the mention that ends at the cursor", () => {
    expect(mentionRangeAround(ranges, 9, "before")).toEqual(ranges[0]);
    expect(mentionRangeAround(ranges, 5, "before")).toBeNull();
  });

  test("finds the mention that starts at the cursor", () => {
    expect(mentionRangeAround(ranges, 5, "after")).toEqual(ranges[0]);
    expect(mentionRangeAround(ranges, 9, "after")).toBeNull();
  });

  test("a cursor inside the mention belongs to it either way", () => {
    expect(mentionRangeAround(ranges, 7, "before")).toEqual(ranges[0]);
    expect(mentionRangeAround(ranges, 7, "after")).toEqual(ranges[0]);
  });
});
