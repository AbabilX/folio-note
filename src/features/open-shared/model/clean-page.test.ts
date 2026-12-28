import { expect, test } from "bun:test";
import { cleanPage } from "./clean-page";

const page = (content: unknown, more: object = {}) => ({ icon: "🌿", layout: { font: "mono", cover: { kind: "image", id: "abc", y: 10 } }, doc: { type: "doc", content }, ...more });
const paragraph = (...content: unknown[]) => ({ type: "paragraph", content });

test("a good page keeps its text, look and files", () => {
  const clean = cleanPage(page([paragraph({ type: "text", text: "হ্যালো" }), { type: "attachment", attrs: { id: "abc", name: "a.png", kind: "image", mime: "image/png", size: 5 } }]));
  expect(clean?.layout).toEqual({ font: "mono", small: false, full: false, cover: { kind: "image", id: "abc", y: 10 } });
  expect(clean?.doc.content?.[0]).toEqual(paragraph({ type: "text", text: "হ্যালো" }) as never);
  expect(clean?.doc.content?.[1].attrs?.id).toBe("abc");
});

test("links to notes, databases and scripts become plain text", () => {
  const links = ["folio://page/1", "folio://database/2", "cairn://page/3", " FOLIO://page/4", "javascript:alert(1)", "attachment:x", "file:///etc/passwd", "https://good.com"];
  const clean = cleanPage(page([paragraph(...links.map((href) => ({ type: "text", text: "x", marks: [{ type: "link", attrs: { href } }] })))]));
  const marks = clean!.doc.content![0].content!.filter((part) => part.marks);
  expect(marks.map((part) => part.marks![0].attrs!.href)).toEqual(["https://good.com"]);
});

test("a page the editor does not know is refused", () => {
  const deep = (levels: number) => Array.from({ length: levels }).reduce<unknown>((inside) => ({ type: "blockquote", content: [inside] }), paragraph());
  const evil: unknown[] = [
    [{ type: "script", content: [] }], [{ type: "databaseBlock", attrs: { id: 3 } }], [paragraph(paragraph())], [paragraph({ type: "text", text: "a", marks: [{ type: "onclick" }] })],
    [{ type: "tableRow", content: [] }], "x", [null], [paragraph({ type: "text", text: "" })], [deep(5000)], [paragraph({ type: "text", text: "a".repeat(300_000) })],
  ];
  for (const content of evil) expect(cleanPage(page(content))).toBeNull();
  expect(cleanPage(page([], { doc: { type: "paragraph" } }))).toBeNull();
});

test("attributes that could carry a style or a script are dropped", () => {
  const clean = cleanPage(page([
    { type: "attachment", attrs: { id: "abc", width: "1px;position:fixed", onerror: "alert(1)", caption: "ok" } },
    { type: "table", content: [{ type: "tableRow", content: [{ type: "tableCell", attrs: { colwidth: ["1;x"], background: "url(//evil)" }, content: [paragraph()] }] }] },
  ]));
  expect(JSON.stringify(clean)).not.toMatch(/onerror|fixed|evil|1;x/);
});

test("a strange layout or icon is made plain", () => {
  const clean = cleanPage(page([paragraph()], { icon: "x".repeat(5000), layout: { font: "url(x)", cover: { kind: "image", id: "../../x" } } }));
  expect(clean).toMatchObject({ icon: "", layout: { font: "default", small: false, full: false } });
  expect(JSON.stringify(clean)).not.toContain("..");
});
