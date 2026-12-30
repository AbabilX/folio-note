import { describe, expect, test } from "bun:test";
import { readdirSync, readFileSync } from "node:fs";
import type { JSONContent } from "@tiptap/core";
import { cleanDocument, MAX_DEPTH, MAX_PARTS } from "./clean-document";
import { ATTRIBUTE_RULES } from "./attribute-rules";
import { editorSchema, textWithLink } from "../testing/samples";

const folder = "crates/folio-markdown/fixtures";
const noFiles = new Map();
const clean = (value: unknown) => cleanDocument(value, noFiles);
const docOf = (...content: unknown[]) => ({ type: "doc", content });

function withoutLinks(node: JSONContent): JSONContent {
  const copy = { ...node };
  if (node.marks) {
    copy.marks = node.marks.filter((mark) => mark.type !== "link");
    if (copy.marks.length === 0) delete copy.marks;
  }
  if (node.content) copy.content = node.content.map(withoutLinks);
  return copy;
}

function nested(depth: number): unknown {
  let node: unknown = { type: "paragraph" };
  for (let level = 0; level < depth; level += 1) node = { type: "blockquote", content: [node] };
  return docOf(node);
}

describe("cleanDocument", () => {
  for (const file of readdirSync(folder).filter((name) => name.endsWith(".json"))) {
    test(`${file} stays as it was, links aside`, () => {
      const stored = JSON.parse(readFileSync(`${folder}/${file}`, "utf8"));
      expect(withoutLinks(clean(stored)!)).toEqual(withoutLinks(stored));
    });
  }

  test("there is a rule for every attribute Folio's schema knows", () => {
    const types = [...Object.values(editorSchema.nodes), ...Object.values(editorSchema.marks)];
    const names = new Set(types.flatMap((type) => Object.keys(type.spec.attrs ?? {})));
    expect([...names].filter((name) => !(name in ATTRIBUTE_RULES))).toEqual([]);
  });

  test("a good link opens a new tab and tells nothing about this page", () => {
    const link = clean(textWithLink("https://example.com", { class: "page-cover-surface", target: "_top", rel: "opener", title: "Site" }));
    expect(link?.content?.[0].content?.[0].marks).toEqual([
      { type: "link", attrs: { href: "https://example.com", title: "Site", target: "_blank", rel: "noopener noreferrer" } },
    ]);
  });

  test("a link to another item stays only in a folder that has the item", () => {
    const marksOf = (href: string, items?: number) => cleanDocument(textWithLink(href, { target: "_top", title: "x" }), noFiles, items)?.content?.[0].content?.[0].marks;
    expect(marksOf("folio://item/1", 2)).toEqual([{ type: "link", attrs: { href: "folio://item/1" } }]);
    expect(marksOf("folio://item/2", 2)).toBeUndefined();
    expect(marksOf("folio://item/0")).toBeUndefined();
    expect(marksOf("folio://page/1", 2)).toBeUndefined();
  });

  test("a bad link turns into plain text", () => {
    for (const href of ["javascript:alert(1)", "folio://page/3", "attachment:x", { evil: 1 }]) {
      expect(clean(textWithLink(href))?.content?.[0].content?.[0]).toEqual({ type: "text", text: "link" });
    }
  });

  test("a wrong attribute value is dropped, so the default is used", () => {
    const cell = { type: "tableCell", attrs: { colspan: 1e9, rowspan: -1, colwidth: ["x"], align: "left;position:fixed", background: "url(x)" } };
    expect(clean(docOf(cell))?.content?.[0].attrs).toEqual({});
    expect(clean(docOf({ type: "attachment", attrs: { name: { a: 1 }, width: "1px;x", onerror: "x" } }))?.content?.[0].attrs).toEqual({});
  });

  test("wrong shapes are refused", () => {
    const bad = [
      null, 1, "doc", [], {}, { type: "page", content: [] }, docOf(null), docOf("x"), docOf({ type: 4 }), docOf({ type: "text", text: 4 }),
      docOf({ type: "text", text: "a", marks: "bold" }), docOf({ type: "text", text: "a", marks: [null] }), { type: "doc", content: { length: 2 } },
      docOf({ type: "paragraph", attrs: [] }),
    ];
    for (const value of bad) expect(clean(value)).toBeNull();
  });

  test("absurd depth and size are refused without a stack overflow", () => {
    expect(clean(nested(100))).not.toBeNull();
    expect(clean(nested(MAX_DEPTH))).toBeNull();
    expect(clean(nested(50_000))).toBeNull();
    expect(clean(docOf(...Array.from({ length: MAX_PARTS + 1 }, () => ({ type: "paragraph" }))))).toBeNull();
    expect(clean(docOf({ type: "text", text: "a".repeat(13_000_000) }))).toBeNull();
  });

  test("letters without a space for ever are refused, a browser needs minutes to wrap them", () => {
    const paragraph = (text: string) => docOf({ type: "paragraph", content: [{ type: "text", text }] });
    expect(clean(paragraph("a".repeat(100_000)))).not.toBeNull();
    expect(clean(paragraph("a word ".repeat(700_000)))).not.toBeNull();
    expect(clean(paragraph("a".repeat(1_000_000)))).toBeNull();
    expect(clean(docOf(...Array.from({ length: 60 }, () => paragraph("a".repeat(50_000)).content[0])))).toBeNull();
  });

  test("a file that cannot be drawn is shown as a card", () => {
    const files = new Map([["s", { id: "s", name: "a.svg", mime: "image/svg+xml", size: 1, kind: "other" as const, path: "" }]]);
    const drawn = cleanDocument(docOf({ type: "attachment", attrs: { id: "s", name: "a.svg", kind: "image" } }), files);
    expect(drawn?.content?.[0].attrs?.kind).toBe("other");
  });
});
