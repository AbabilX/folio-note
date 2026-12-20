import { expect, test } from "bun:test";
import { hasAttachmentLinks } from "./has-attachment-links";

test("finds an attachment link anywhere, including inside a table cell", () => {
  expect(hasAttachmentLinks("| h |\n| --- |\n| [📎 small.png](attachment:abc123#w=80) |")).toBe(true);
  expect(hasAttachmentLinks("[📎 a.pdf](attachment:abc123)")).toBe(true);
});

test("ignores pages without files and ordinary links", () => {
  expect(hasAttachmentLinks("plain text")).toBe(false);
  expect(hasAttachmentLinks("[x](https://example.com) [y](folio://page/4)")).toBe(false);
  expect(hasAttachmentLinks("the word attachment: alone")).toBe(false);
});
