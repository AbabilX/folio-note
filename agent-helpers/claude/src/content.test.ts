import { describe, expect, test } from "bun:test";
import { promptContent } from "./content";

describe("prompt content", () => {
  test("plain text stays one text block", () => {
    expect(promptContent("hi", [])).toEqual([{ type: "text", text: "hi" }]);
  });

  test("attachments come first as image, document and text blocks", () => {
    const blocks = promptContent("what is this?", [
      { kind: "image", name: "a.png", media_type: "image/png", data: "iVBOR" },
      { kind: "pdf", name: "b.pdf", media_type: "application/pdf", data: "JVBER" },
      { kind: "text", name: "Pasted text", media_type: "text/plain", data: "log" },
    ]);
    expect(blocks).toEqual([
      { type: "image", source: { type: "base64", media_type: "image/png", data: "iVBOR" } },
      { type: "document", source: { type: "base64", media_type: "application/pdf", data: "JVBER" }, title: "b.pdf" },
      { type: "text", text: "<pasted_text>\nlog\n</pasted_text>" },
      { type: "text", text: "what is this?" },
    ]);
  });

  test("an unknown kind or image type is dropped, never sent raw", () => {
    const blocks = promptContent("x", [{ kind: "image", name: "a.svg", media_type: "image/svg+xml", data: "PHN2Zz4=" }, { kind: "zip" as never, name: "z", media_type: "x", data: "y" }]);
    expect(blocks).toEqual([{ type: "text", text: "x" }]);
  });
});
