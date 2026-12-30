import { expect, test } from "bun:test";
import { cleanContent } from "./clean-content";

const link = (href: string) => ({ type: "text", text: "x", marks: [{ type: "link", attrs: { href } }] });
const page = (...content: object[]) => ({ icon: "", layout: {}, doc: { type: "doc", content: [{ type: "paragraph", content }] } });
const pageItem = (more: object = {}) => ({ kind: "page", title: "Plan", page: page(), ...more });
const fileItem = (more: object = {}) => ({ kind: "file", title: "a.pdf", icon: "", file: "abc", ...more });
const folder = (items: unknown, more: object = {}) => ({ folder: { icon: "🌿", items, ...more } });

test("a single page is cleaned as before", () => {
  expect(cleanContent({ page: page(link("folio://item/0")) })).toEqual({ page: { icon: "", layout: { font: "default", small: false, full: false }, doc: { type: "doc", content: [{ type: "paragraph", content: [{ type: "text", text: "x" }] }] } } });
});

test("a good folder keeps its items and the links between them", () => {
  const clean = cleanContent(folder([pageItem({ page: page(link("folio://item/1"), link("folio://item/2"), link("folio://page/3"), link("javascript:alert(1)")) }), fileItem({ extra: "no" })]));
  expect(clean).toMatchObject({ folder: { icon: "🌿", items: [{ kind: "page", title: "Plan" }, fileItem()] } });
  expect(JSON.stringify(clean)).not.toMatch(/javascript|item\/2|folio:\/\/page|extra/);
  expect(JSON.stringify(clean)).toContain("folio://item/1");
});

test("one unsound thing makes the whole folder damaged", () => {
  const evil: unknown[] = [
    folder([]), folder(Array.from({ length: 6 }, () => pageItem())), folder("x"), folder([null]), folder([pageItem({ kind: "folder" })]),
    folder([pageItem({ title: 4 })]), folder([pageItem({ page: null })]), folder([pageItem({ page: { icon: 1, layout: {}, doc: {} } })]),
    folder([pageItem(), pageItem({ page: page({ type: "script" }) })]), folder([fileItem({ file: 1 })]), folder([fileItem({ file: "" })]),
    folder([fileItem({ icon: null })]), folder([fileItem()], { icon: 5 }), { folder: null }, { ...folder([fileItem()]), page: page() }, {}, null, "x", { page: null },
  ];
  for (const content of evil) expect(cleanContent(content)).toBeNull();
});

test("endless names and icons are cut", () => {
  const clean = cleanContent(folder([fileItem({ title: "আ".repeat(5000), icon: "x".repeat(5000) })], { icon: "x".repeat(5000) }));
  expect(clean).toMatchObject({ folder: { icon: "", items: [{ icon: "" }] } });
  if (!clean || !("folder" in clean)) throw new Error("refused");
  expect(clean.folder.items[0].title).toHaveLength(500);
});
