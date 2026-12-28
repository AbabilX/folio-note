import { describe, expect, test } from "bun:test";
import { sampleNote } from "../testing/samples";
import { readNote } from "./read-note";

const reasonOf = (value: unknown) => {
  const result = readNote(value);
  return "reason" in result ? result.reason : null;
};

describe("readNote", () => {
  test("reads a note", () => {
    const result = readNote(sampleNote());
    if ("reason" in result) throw new Error(result.reason);
    expect(result.note.title).toBe("Trip plan");
    expect(result.note.icon).toBe("🌿");
    expect(result.note.layout).toEqual({ font: "serif", small: false, full: false, cover: undefined });
    expect(result.note.doc).toEqual({ type: "doc", content: [{ type: "paragraph" }] });
  });

  test("a newer format is said, not guessed", () => {
    expect(reasonOf(sampleNote({ format: 2 }))).toBe("newer-format");
    expect(reasonOf(sampleNote({ format: 2, page: "new shape" }))).toBe("newer-format");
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
      if ("reason" in result) throw new Error(result.reason);
      expect(result.note.layout).toEqual({ font: "default", small: false, full: false, cover: undefined });
    }
  });
});
