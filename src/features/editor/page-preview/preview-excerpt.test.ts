import { describe, expect, test } from "bun:test";
import { previewExcerpt } from "./preview-excerpt";

const paragraph = (text: string) => ({ type: "paragraph", content: [{ type: "text", text }] });
const doc = (...content: unknown[]) => JSON.stringify({ type: "doc", content });

describe("previewExcerpt", () => {
  test("puts each block on its own line and skips empty ones", () => {
    const list = { type: "bulletList", content: [{ type: "listItem", content: [paragraph("milk")] }] };
    expect(previewExcerpt(doc(paragraph("Buy"), { type: "paragraph" }, list))).toBe("Buy\nmilk");
  });

  test("joins marked runs of one line and keeps markup as plain text", () => {
    const line = { type: "paragraph", content: [{ type: "text", text: "<b>hi" }, { type: "text", text: "</b>", marks: [{ type: "bold" }] }] };
    expect(previewExcerpt(doc(line))).toBe("<b>hi</b>");
  });

  test("cuts at 300 characters with an ellipsis, without splitting a character", () => {
    const cut = previewExcerpt(doc(paragraph("😀".repeat(400)), paragraph("tail")));
    expect(Array.from(cut)).toHaveLength(300);
    expect(cut.endsWith("😀…")).toBe(true);
  });

  test("keeps a Bangla vowel sign with its letter at the cut", () => {
    const cut = previewExcerpt(doc(paragraph("কি".repeat(300))));
    expect(cut.length).toBeLessThanOrEqual(300);
    expect(cut.endsWith("কি…")).toBe(true);
  });

  test("damaged or empty content gives nothing", () => {
    expect(previewExcerpt("")).toBe("");
    expect(previewExcerpt("not json")).toBe("");
  });
});
