import { describe, expect, test } from "bun:test";
import { readdirSync, readFileSync } from "node:fs";
import { loadAttachment } from "../lib/attachment-cache";
import { openNote } from "./open-note";
import { sampleFileItem, sampleFolder, sampleNote, samplePageItem, textWithLink } from "./testing/samples";

const folder = "crates/folio-markdown/fixtures";
const noteWith = (doc: unknown, more = {}) => sampleNote({ page: { ...sampleNote().page, doc }, ...more });

describe("openNote", () => {
  for (const file of readdirSync(folder).filter((name) => name.endsWith(".json"))) {
    test(`${file} opens`, async () => {
      expect(await openNote(noteWith(JSON.parse(readFileSync(`${folder}/${file}`, "utf8"))))).toHaveProperty("note");
    });
  }

  test("a block this viewer does not know is a problem, not a hole in the page", async () => {
    expect(await openNote(noteWith({ type: "doc", content: [{ type: "hologram" }] }))).toEqual({ reason: "invalid" });
  });

  test("the files of the note are ready for Folio's components", async () => {
    const url = "https://assetsbox.ababilx.com/docs/a.png";
    await openNote(sampleNote({ attachments: { "open-note-file": { url, name: "a.png", mime: "image/png", size: 1, kind: "image" } } }));
    expect((await loadAttachment("open-note-file")).path).toBe(url);
  });
});

describe("openNote, a shared folder", () => {
  const code = { type: "doc", content: [{ type: "codeBlock", content: [{ type: "text", text: "a" }] }] };
  const unknown = { type: "doc", content: [{ type: "hologram" }] };

  test("every page is ready, each with the blocks it needs", async () => {
    const opened = await openNote(sampleFolder([samplePageItem("a"), sampleFileItem(), samplePageItem("b", code)]));
    if (!("folder" in opened)) throw new Error("not a folder");
    const [plain, file, coded] = opened.folder.items;
    const names = (item: typeof plain) => (item.kind === "page" ? item.extensions.map((extension) => extension.name) : []);
    expect(file.kind).toBe("file");
    expect(names(plain)).not.toContain("codeBlock");
    expect(names(coded)).toContain("codeBlock");
  });

  test("links between the pages are drawn as Folio draws them, with the name the page has now", async () => {
    const linked = textWithLink("folio://item/1");
    const opened = await openNote(sampleFolder([samplePageItem("a", linked), samplePageItem("New name")]));
    if (!("folder" in opened) || opened.folder.items[0].kind !== "page") throw new Error("not a folder with a page");
    const chips = opened.folder.items[0].extensions.find((extension) => extension.name === "itemChips");
    expect(chips?.options.labels.map((label: { title: string }) => label.title)).toEqual(["a", "New name"]);
    const single = await openNote(noteWith(linked));
    if (!("note" in single)) throw new Error("not a note");
    expect(single.extensions.some((extension) => extension.name === "itemChips")).toBe(false);
  });

  test("a page that does not fit makes the whole folder a problem, at the start", async () => {
    expect(await openNote(sampleFolder([samplePageItem(), samplePageItem("b", unknown)]))).toEqual({ reason: "invalid" });
  });

  test("the files of the folder are ready for Folio's components", async () => {
    const url = "https://assetsbox.ababilx.com/docs/b.png";
    await openNote(sampleFolder([sampleFileItem("open-folder-file")], { attachments: { "open-folder-file": { url, name: "b.png", mime: "image/png", size: 1, kind: "image" } } }));
    expect((await loadAttachment("open-folder-file")).path).toBe(url);
  });
});
