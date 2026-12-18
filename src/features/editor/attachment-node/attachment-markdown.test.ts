import { describe, expect, test } from "bun:test";
import { attachmentMarkdown, readAttachmentHref } from "./attachment-markdown";

const photo = { id: "img456", name: "photo.png", width: null, align: null, caption: null };

describe("attachmentMarkdown", () => {
  test("plain attachment keeps the old form", () => {
    expect(attachmentMarkdown(photo)).toBe("[📎 photo.png](attachment:img456)");
  });

  test("width, align and caption", () => {
    expect(attachmentMarkdown({ ...photo, width: 420, align: "center", caption: "Sunset" })).toBe(
      '[📎 photo.png](attachment:img456#w=420&a=center "Sunset")',
    );
  });

  test("caption quotes, backslashes and line breaks", () => {
    expect(attachmentMarkdown({ ...photo, caption: 'আমার "ছবি"\\\nok' })).toBe(
      '[📎 photo.png](attachment:img456 "আমার \\"ছবি\\"\\\\ ok")',
    );
  });

  test("bad values are left out", () => {
    expect(attachmentMarkdown({ ...photo, width: -3, align: "middle", caption: "  " })).toBe("[📎 photo.png](attachment:img456)");
  });

  test("brackets in the name are removed", () => {
    expect(attachmentMarkdown({ ...photo, name: "a [b] c" })).toBe("[📎 a b c](attachment:img456)");
  });
});

describe("readAttachmentHref", () => {
  test("reads id, width and align", () => {
    expect(readAttachmentHref("attachment:img456#w=420&a=right")).toEqual({ id: "img456", width: 420, align: "right" });
  });

  test("plain id", () => {
    expect(readAttachmentHref("attachment:abc123")).toEqual({ id: "abc123", width: null, align: null });
  });

  test("ignores bad values", () => {
    expect(readAttachmentHref("attachment:x#w=abc&a=middle")).toEqual({ id: "x", width: null, align: null });
    expect(readAttachmentHref("attachment:x#w=0")).toEqual({ id: "x", width: null, align: null });
  });

  test("not an attachment", () => {
    expect(readAttachmentHref("https://example.com")).toBeNull();
    expect(readAttachmentHref("attachment:")).toBeNull();
  });
});
