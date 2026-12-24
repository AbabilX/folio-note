import { describe, expect, test } from "bun:test";
import type { JSONContent } from "@tiptap/core";
import { headlessEditor, paragraph } from "../table/headless-editor";
import { findDatabaseBlocks } from "./database-paragraphs";

const linked = (href: string, text = "Trips"): JSONContent => ({ type: "text", text, marks: [{ type: "link", attrs: { href } }] });
const line = (...content: JSONContent[]): JSONContent => ({ type: "paragraph", content });
const found = (...blocks: JSONContent[]) => findDatabaseBlocks(headlessEditor(...blocks).state.doc);

describe("findDatabaseBlocks", () => {
  test("finds a top level paragraph that holds only the link", () => {
    expect(found(paragraph("a"), line(linked("folio://database/4?view=7")))).toEqual([
      { key: "database:4:0", databaseId: 4, viewId: 7, title: "Trips", from: 3, to: 10 },
    ]);
  });

  test("spaces around the link and bold text are fine", () => {
    expect(found(line(linked("folio://database/4"), { type: "text", text: "  " }))).toHaveLength(1);
    const bold = linked("folio://database/4", "Tr");
    bold.marks!.push({ type: "bold" });
    expect(found(line(bold, linked("folio://database/4", "ips")))[0].title).toBe("Trips");
  });

  test("text beside the link, other links and nested paragraphs stay text", () => {
    expect(found(line({ type: "text", text: "See " }, linked("folio://database/4")))).toEqual([]);
    expect(found(line(linked("folio://page/4")), line(linked("https://a.com")), paragraph())).toEqual([]);
    expect(found({ type: "blockquote", content: [line(linked("folio://database/4"))] })).toEqual([]);
    expect(found({ type: "heading", attrs: { level: 1 }, content: [linked("folio://database/4")] })).toEqual([]);
  });

  test("blocks of the same database get their own key", () => {
    const keys = found(line(linked("folio://database/4")), line(linked("folio://database/5")), line(linked("folio://database/4?view=2"))).map((block) => block.key);
    expect(keys).toEqual(["database:4:0", "database:5:0", "database:4:1"]);
  });
});
