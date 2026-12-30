import { afterEach, beforeEach, expect, test } from "bun:test";
import { installAppWindow } from "../../../lib/testing/fake-app-window";
import type { TreeNode } from "../../../lib/types";
import { readNote } from "../../../web-viewer/note/read-note";
import { cleanDocument } from "../../../web-viewer/note/clean-document";
import { makeRow } from "../../database/model/test-fixtures";
import { useDatabaseIdsStore } from "../../database/store";
import { buildFolder, readFolder } from "./share-folder";

const node = (id: number, parent_id: number | null, more: Partial<TreeNode> = {}): TreeNode => ({ ...makeRow(id, `N${id}`).node, parent_id, position: id, ...more });
const folder = node(1, null, { kind: "folder", title: "Trip", icon: "🌿" });
const link = (href: string) => ({ type: "text", text: "x", marks: [{ type: "link", attrs: { href } }] });

let nodes: TreeNode[] = [];
let texts: Record<number, object[]> = {};
let read: number[] = [];
let restore: () => unknown;

beforeEach(() => {
  nodes = [folder, node(2, 1, { title: "Plan" }), node(3, 1, { title: "ticket.pdf", kind: "file", attachment_id: "abc" }), node(4, 1, { title: "" })];
  texts = {};
  read = [];
  restore = installAppWindow({
    list_nodes: () => nodes,
    list_databases: () => [],
    get_page: ({ id }) => (read.push(id as number), { id, title: "", content: JSON.stringify({ type: "doc", content: [{ type: "paragraph", content: texts[id as number] ?? [] }] }) }),
  });
});
afterEach(() => {
  restore();
  useDatabaseIdsStore.setState({ ids: new Set(), isLoaded: false });
});

const hrefs = (content: Awaited<ReturnType<typeof buildFolder>>, index: number) => {
  const item = content.items[index];
  if (item.kind !== "page") throw new Error("not a page");
  return item.page.doc.content![0].content!.map((part) => part.marks?.[0]?.attrs?.href ?? null);
};

test("a folder goes out with its pages and files in order", async () => {
  const content = await buildFolder(await readFolder(folder));
  expect(content).toMatchObject({ icon: "🌿", items: [{ kind: "page", title: "Plan" }, { kind: "file", title: "ticket.pdf", icon: "", file: "abc" }, { kind: "page", title: "" }] });
  expect(read).toEqual([2, 4]);
});

test("links between items stay as item links, every other local link is plain text", async () => {
  texts[2] = ["folio://page/4", "cairn://page/3", "folio://page/2", "folio://page/99", "folio://page/1", "folio://item/0", "file:///etc/passwd", "https://a.com"].map(link);
  const content = await buildFolder(await readFolder(folder));
  expect(hrefs(content, 0)).toEqual(["folio://item/2", "folio://item/1", "folio://item/0", null, null, null, null, "https://a.com"]);
  expect(JSON.stringify(content)).not.toMatch(/folio:\/\/page|cairn:|file:\/\//);
  const item = content.items[0];
  if (item.kind !== "page") throw new Error("not a page");
  expect(cleanDocument(item.page.doc, new Map(), content.items.length)).toBeTruthy();
});

test("the web page accepts what goes out", async () => {
  texts[2] = [link("folio://page/4")];
  nodes[2] = { ...nodes[2], attachment_id: null };
  const content = await buildFolder(await readFolder(folder));
  const note = readNote({ v: 1, kind: "folio", format: 2, live: false, title: "Trip", files: [], folder: JSON.parse(JSON.stringify(content)), attachments: {} });
  if (!("folder" in note)) throw new Error("the web page refused the folder");
});

test("five items go, six or none or a thousand do not, and no page is read", async () => {
  for (const count of [0, 6, 1000]) {
    nodes = [folder, ...Array.from({ length: count }, (_, index) => node(index + 2, 1))];
    const contents = await readFolder(folder);
    expect(contents.items).toHaveLength(count);
    await expect(buildFolder(contents)).rejects.toBe(count === 0 ? "folder_empty" : "too_many_items");
  }
  expect(read).toEqual([]);
  nodes = [folder, ...Array.from({ length: 5 }, (_, index) => node(index + 2, 1))];
  expect((await buildFolder(await readFolder(folder))).items).toHaveLength(5);
});

test("the folder is read fresh, with its newest name", async () => {
  nodes = [{ ...folder, title: "Bangkok" }, node(2, 1)];
  expect((await readFolder(folder)).folder.title).toBe("Bangkok");
});

test("a folder that is gone or in the Trash is not shared", async () => {
  nodes = [{ ...folder, trashed_at: 1 }];
  await expect(readFolder(folder)).rejects.toBe("page_gone");
  nodes = [];
  await expect(readFolder(folder)).rejects.toBe("page_gone");
});
