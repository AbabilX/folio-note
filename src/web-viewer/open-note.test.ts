import { describe, expect, test } from "bun:test";
import { readdirSync, readFileSync } from "node:fs";
import { loadAttachment } from "../lib/attachment-cache";
import { openNote } from "./open-note";
import { sampleNote } from "./testing/samples";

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
