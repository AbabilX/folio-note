import { describe, expect, test } from "bun:test";
import type { JSONContent } from "@tiptap/react";
import { databaseIdsIn, readablePage } from "./readable-page";

const text = (value: string, marks?: JSONContent["marks"]): JSONContent => ({ type: "text", text: value, ...(marks && { marks }) });
const paragraph = (...content: JSONContent[]): JSONContent => ({ type: "paragraph", content });
const doc = (...content: JSONContent[]): JSONContent => ({ type: "doc", content });
const link = (href: string, label = "Plan") => paragraph(text(label, [{ type: "link", attrs: { href } }]));
const table: JSONContent = { type: "table", content: [] };
const blocks = (page: JSONContent, tables = new Map()) => readablePage(page, tables).content;

describe("dates", () => {
  test("read as a day, also in to-dos", () => {
    const todo = { type: "taskItem", attrs: { checked: false }, content: [paragraph(text("Pay @2026-12-05 now"))] };
    expect(blocks(doc(todo))).toEqual([{ ...todo, content: [paragraph(text("Pay 5 Dec 2026 now"))] }]);
  });

  test("stay as typed in code, links, addresses and when they are not real", () => {
    const same = [
      { type: "codeBlock", content: [text("@2026-12-05")] },
      paragraph(text("@2026-12-05", [{ type: "code" }])),
      paragraph(text("@2026-12-05", [{ type: "link", attrs: { href: "https://a.b" } }])),
      paragraph(text("me@2026-12-05 and @2026-02-31")),
    ];
    expect(blocks(doc(...same))).toEqual(same);
  });
});

describe("databases inside a page", () => {
  test("become their title and table", () => {
    const tables = new Map([[3, { title: "Content plan", table }]]);
    expect(databaseIdsIn(doc(link("folio://database/3?view=9"), link("folio://database/3"), link("folio://page/4")))).toEqual([3]);
    expect(blocks(doc(link("folio://database/3?view=9")), tables)).toEqual([{ type: "heading", attrs: { level: 3 }, content: [text("Content plan")] }, table]);
  });

  test("stay a link when they could not be read, or sit in a sentence", () => {
    const sentence = paragraph(text("See "), text("Plan", [{ type: "link", attrs: { href: "folio://database/3" } }]));
    expect(blocks(doc(link("folio://database/3"), sentence))).toEqual([link("folio://database/3"), sentence]);
    expect(databaseIdsIn(doc(sentence))).toEqual([]);
  });
});

test("the table of contents becomes a list of the headings", () => {
  const heading = (level: number, value: string): JSONContent => ({ type: "heading", attrs: { level }, content: [text(value)] });
  const [list] = blocks(doc(paragraph(text("[[toc]]")), heading(1, "One"), heading(2, "দুই"))) ?? [];
  expect(list).toEqual({ type: "bulletList", content: ["One", "দুই"].map((value) => ({ type: "listItem", content: [paragraph(text(value))] })) });
  expect(blocks(doc(paragraph(text("[[toc]]"))))).toEqual([]);
});

test("the page itself is not changed", () => {
  const page = doc(paragraph(text("@2026-12-05")));
  readablePage(page, new Map());
  expect(page.content?.[0].content?.[0].text).toBe("@2026-12-05");
});
