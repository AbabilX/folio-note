import { describe, expect, test } from "bun:test";
import { sampleFileItem, sampleFolder, sampleNote, samplePageItem, textWithLink } from "../testing/samples";
import { readNote } from "./read-note";

const reasonOf = (value: unknown) => {
  const result = readNote(value);
  return "reason" in result ? result.reason : null;
};

describe("readNote", () => {
  test("reads a note", () => {
    const result = readNote(sampleNote());
    if (!("note" in result)) throw new Error("not a note");
    expect(result.note.title).toBe("Trip plan");
    expect(result.note.icon).toBe("🌿");
    expect(result.note.layout).toEqual({ font: "serif", small: false, full: false, cover: undefined });
    expect(result.note.doc).toEqual({ type: "doc", content: [{ type: "paragraph" }] });
  });

  test("a newer format is said, not guessed", () => {
    expect(reasonOf(sampleNote({ format: 3 }))).toBe("newer-format");
    expect(reasonOf(sampleNote({ format: 3, page: "new shape" }))).toBe("newer-format");
    expect(reasonOf(sampleFolder(undefined, { format: 3 }))).toBe("newer-format");
    expect(reasonOf(sampleNote({ v: 2 }))).toBe("newer-format");
  });

  test("wrong shapes are invalid", () => {
    const page = sampleNote().page;
    const bad = [
      undefined, null, 5, "x", [], {}, sampleNote({ kind: "docs" }), sampleNote({ format: 0 }), sampleNote({ format: "2" }), sampleNote({ format: 1.5 }),
      sampleNote({ format: NaN }), sampleNote({ v: "1" }), sampleNote({ title: 5 }), sampleNote({ page: null }), sampleNote({ page: { ...page, icon: 4 } }),
      sampleNote({ page: { ...page, doc: null } }), sampleNote({ title: "a".repeat(20_000) }),
    ];
    for (const value of bad) expect(reasonOf(value)).toBe("invalid");
  });

  test("odd layout and missing attachments fall back to the normal look", () => {
    for (const layout of [undefined, null, 4, "x", { font: "comic", small: 1, cover: { kind: "image", id: "../x" } }]) {
      const result = readNote(sampleNote({ page: { ...sampleNote().page, layout }, attachments: undefined }));
      if (!("note" in result)) throw new Error("not a note");
      expect(result.note.layout).toEqual({ font: "default", small: false, full: false, cover: undefined });
    }
  });
});

function folderOf(value: unknown) {
  const result = readNote(value);
  if (!("folder" in result)) throw new Error(JSON.stringify(result));
  return result.folder;
}

describe("readNote, a shared folder", () => {
  test("reads pages and files in their order", () => {
    const folder = folderOf(sampleFolder());
    expect(folder.title).toBe("Trip");
    expect(folder.items.map((item) => item.kind)).toEqual(["page", "file"]);
    const [page, file] = folder.items;
    if (page.kind !== "page" || file.kind !== "file") throw new Error("wrong kinds");
    expect(page.note.title).toBe("Plan");
    expect(page.note.doc.type).toBe("doc");
    expect(file.title).toBe("ticket.pdf");
    expect(file.file?.name).toBe("ticket.pdf");
  });

  test("a file that is missing, unknown or not trusted is lost", () => {
    const evil = { url: "https://evil.test/docs/a.png", name: "a.png", mime: "image/png", size: 1, kind: "image" };
    const items = [sampleFileItem("missing"), sampleFileItem("nope"), sampleFileItem("constructor"), sampleFileItem("evil")];
    const folder = folderOf(sampleFolder(items, { attachments: { evil, missing: undefined } }));
    for (const item of folder.items) expect(item.kind === "file" && item.file).toBeNull();
  });

  test("1 to 5 items", () => {
    const many = (count: number) => Array.from({ length: count }, () => samplePageItem());
    expect(folderOf(sampleFolder(many(1))).items).toHaveLength(1);
    expect(folderOf(sampleFolder(many(5))).items).toHaveLength(5);
    expect(reasonOf(sampleFolder(many(0)))).toBe("invalid");
    expect(reasonOf(sampleFolder(many(6)))).toBe("invalid");
  });

  test("links between items stay only when the item is there", () => {
    const items = [samplePageItem("a", textWithLink("folio://item/1")), samplePageItem("b", textWithLink("folio://item/2"))];
    const marks = folderOf(sampleFolder(items)).items.map((item) => item.kind === "page" && item.note.doc.content?.[0].content?.[0].marks);
    expect(marks).toEqual([[{ type: "link", attrs: { href: "folio://item/1" } }], undefined]);
  });

  test("a single note has no item links", () => {
    const result = readNote(sampleNote({ page: { ...sampleNote().page, doc: textWithLink("folio://item/0") } }));
    if (!("note" in result)) throw new Error("not a note");
    expect(result.note.doc.content?.[0].content?.[0]).toEqual({ type: "text", text: "link" });
  });

  test("one unsound item makes the whole folder invalid", () => {
    const good = samplePageItem();
    const bad = [
      null, 4, {}, { ...good, kind: "folder" }, { ...good, kind: "__proto__" }, { ...good, title: 5 }, { ...good, title: "a".repeat(20_000) },
      { ...good, page: null }, { ...good, page: { icon: 1, doc: good.page.doc } }, samplePageItem("x", null), samplePageItem("x", { type: "page" }),
      { ...sampleFileItem(), file: 4 }, { ...sampleFileItem(), file: undefined }, { ...sampleFileItem(), icon: {} }, { ...sampleFileItem(), title: null },
    ];
    for (const item of bad) expect(reasonOf(sampleFolder([good, item]))).toBe("invalid");
  });

  test("wrong folder shapes and mixed up formats", () => {
    const bad = [
      sampleFolder(undefined, { folder: null }), sampleFolder(undefined, { folder: { icon: "", items: { length: 1 } } }),
      sampleFolder(undefined, { folder: { items: [samplePageItem()] } }), sampleFolder(undefined, { title: 3 }),
      sampleFolder(undefined, { format: 1 }), sampleNote({ format: 2 }),
    ];
    for (const value of bad) expect(reasonOf(value)).toBe("invalid");
  });
});
