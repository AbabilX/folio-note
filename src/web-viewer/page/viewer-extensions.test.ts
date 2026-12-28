import { describe, expect, test } from "bun:test";
import { readdirSync, readFileSync } from "node:fs";
import { getSchema } from "@tiptap/core";
import type { Schema } from "@tiptap/pm/model";
import { buildExtensions } from "../../features/editor/editor-extensions";
import { ViewerCodeBlock } from "../code/viewer-code-block";
import { editorSchema } from "../testing/samples";
import { buildViewerExtensions, EDITING_ONLY, fitsSchema, usesCode } from "./viewer-extensions";

const folder = "crates/folio-markdown/fixtures";
const fixtures = readdirSync(folder).filter((name) => name.endsWith(".json"));
const viewerSchema = getSchema(buildViewerExtensions(ViewerCodeBlock));

function rulesOf(schema: Schema) {
  const nodes = Object.entries(schema.nodes).map(([name, type]) => [name, type.spec.content ?? "", type.spec.marks, type.spec.group, type.spec.attrs ?? {}]);
  const marks = Object.entries(schema.marks).map(([name, type]) => [name, type.spec.excludes, type.spec.attrs ?? {}]);
  return JSON.stringify([nodes.sort(), marks.sort()]);
}

describe("the viewer reads what the editor writes", () => {
  test("both have the same schema", () => {
    expect(rulesOf(viewerSchema)).toBe(rulesOf(editorSchema));
  });

  test("an editor extension is in the viewer or named as editing only", () => {
    const inViewer = buildViewerExtensions(ViewerCodeBlock).map((extension) => extension.name);
    const missing = buildExtensions(() => {}).map((extension) => extension.name).filter((name) => !inViewer.includes(name));
    expect(missing.sort()).toEqual([...EDITING_ONLY].sort());
  });

  for (const file of fixtures) {
    test(`${file} fits`, () => {
      const stored = JSON.parse(readFileSync(`${folder}/${file}`, "utf8"));
      expect(fitsSchema(stored, buildViewerExtensions(ViewerCodeBlock))).toBe(true);
      if (!usesCode(stored)) expect(fitsSchema(stored, buildViewerExtensions(null))).toBe(true);
    });
  }

  test("unknown blocks, unknown marks and broken structure do not fit", () => {
    const docOf = (node: object) => ({ type: "doc", content: [node] });
    const bad = [
      docOf({ type: "hologram" }), docOf({ type: "__proto__" }), docOf({ type: "constructor" }), docOf({ type: "text", text: "loose" }),
      docOf({ type: "details", content: [{ type: "detailsSummary" }] }), docOf({ type: "columns", content: [] }), docOf({ type: "doc", content: [] }),
      docOf({ type: "paragraph", content: [{ type: "text", text: "a", marks: [{ type: "blink" }] }] }), { type: "doc" },
    ];
    for (const doc of bad) expect(fitsSchema(doc, buildViewerExtensions(null))).toBe(false);
  });
});
