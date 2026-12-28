import { afterEach, beforeEach, expect, test } from "bun:test";
import { readdirSync, readFileSync } from "node:fs";
import { installAppWindow } from "../../../lib/testing/fake-app-window";
import { readNote } from "../../../web-viewer/note/read-note";
import { fitsSchema, loadViewerExtensions } from "../../../web-viewer/page/viewer-extensions";
import { useDatabaseIdsStore } from "../../database/store";
import { makeField, makeRow } from "../../database/model/test-fixtures";
import { sharePage } from "./share-page";

const text = (value: string, href?: string) => ({ type: "text", text: value, ...(href ? { marks: [{ type: "bold" }, { type: "link", attrs: { href } }] } : {}) });
const paragraph = (...content: object[]) => ({ type: "paragraph", content });
const databaseLine = (id: number) => ({ type: "paragraph", content: [{ type: "text", text: "Costs", marks: [{ type: "link", attrs: { href: `folio://database/${id}?view=2` } }] }] });
const trips = { node: makeRow(9, "Costs").node, fields: [makeField(1, "text", "Note")], views: [], rows: [makeRow(10, "Rent", { values: { 1: "monthly" } })] };

let content: object = {};
let restore: () => unknown;

beforeEach(() => {
  restore = installAppWindow({
    get_page: () => ({ id: 1, title: "Trip", content: JSON.stringify({ type: "doc", content }) }),
    get_database: ({ pageId }) => (pageId === 9 ? trips : Promise.reject("item not found")),
  });
});
afterEach(() => {
  restore();
  useDatabaseIdsStore.setState({ ids: new Set() });
});

const node = { ...makeRow(1, "Trip").node, icon: "🌿", layout: '{"font":"serif","full":true}' };

/** What the web page makes of it. */
async function shownOnTheWeb(page: object, attachments: object = {}) {
  const read = readNote({ v: 1, kind: "folio", format: 1, live: false, title: "Trip", files: [], page: JSON.parse(JSON.stringify(page)), attachments });
  if ("reason" in read) throw new Error(`the web page refused it: ${read.reason}`);
  expect(fitsSchema(read.note.doc, await loadViewerExtensions(read.note.doc))).toBe(true);
  return read.note;
}

test("links to other notes become plain text, web links stay", async () => {
  content = [paragraph(text("Plan", "folio://page/7"), text("Old", "cairn://page/8"), text("File", "file:///Users/nila/secret.txt"), text("Site", "https://a.com"), text("Mail", "mailto:a@b.com"))];
  const page = await sharePage(node);
  expect(JSON.stringify(page)).not.toMatch(/folio:|cairn:|file:|secret/);
  const marks = page.doc.content![0].content!.map((part) => part.marks?.map((mark) => mark.type));
  expect(marks).toEqual([["bold"], ["bold"], ["bold"], ["bold", "link"], ["bold", "link"]]);
  await shownOnTheWeb(page);
});

test("a database in the page becomes its title and a table", async () => {
  content = [databaseLine(9), databaseLine(99), paragraph(text("[[toc]]")), paragraph(text("Due @2026-12-30"))];
  const { doc } = await sharePage(node);
  expect(doc.content!.map((block) => block.type)).toEqual(["heading", "table", "paragraph", "paragraph", "paragraph"]);
  expect(JSON.stringify(doc.content![1])).toContain("monthly");
  expect(doc.content![2]).toEqual(paragraph(text("Costs")));
  expect(JSON.stringify(doc.content!.slice(3))).toBe(JSON.stringify([paragraph(text("[[toc]]")), paragraph(text("Due @2026-12-30"))]));
  await shownOnTheWeb({ icon: "", layout: {}, doc });
});

test("a page that is a database is sent as its description and a table", async () => {
  useDatabaseIdsStore.setState({ ids: new Set([9]) });
  content = [paragraph(text("About"))];
  const { doc } = await sharePage({ ...node, id: 9 });
  expect(doc.content!.map((block) => block.type)).toEqual(["paragraph", "table"]);
});

test("the look of the page goes along, and nothing else of the page", async () => {
  content = [paragraph()];
  const page = await sharePage(node);
  expect(page).toEqual({ icon: "🌿", layout: { font: "serif", small: false, full: true, cover: null }, doc: { type: "doc", content: [{ type: "paragraph", content: [] }] } });
});

test("an empty page can be shared", async () => {
  restore();
  restore = installAppWindow({ get_page: () => ({ id: 1, title: "", content: "" }) });
  await shownOnTheWeb(await sharePage(node));
});

test("a page the web would refuse is not sent", async () => {
  content = [paragraph(text("a".repeat(300_000)))];
  await expect(sharePage(node)).rejects.toBe("not_showable");
});

const fixtures = "crates/folio-markdown/fixtures";
for (const file of readdirSync(fixtures).filter((name) => name.endsWith(".json"))) {
  test(`every kind of block is accepted by the web page: ${file}`, async () => {
    content = JSON.parse(readFileSync(`${fixtures}/${file}`, "utf8")).content;
    await shownOnTheWeb(await sharePage(node));
  });
}
