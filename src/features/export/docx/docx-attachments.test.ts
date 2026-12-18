import { expect, test } from "bun:test";
import { docxParts } from "./docx-test-helpers";

const PNG_1PX = Uint8Array.from(atob("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg=="), (c) => c.charCodeAt(0));

test("image attachments are embedded when loaded", async () => {
  const images = new Map([["img1", { data: PNG_1PX, type: "png" as const, width: 1, height: 1 }]]);
  const { body, names } = await docxParts([{ type: "attachment", attrs: { id: "img1", name: "pic.png", kind: "image" } }], "", images);
  expect(body).toContain("<w:drawing>");
  expect(names.some((name) => name.startsWith("word/media/"))).toBe(true);
});

test("other attachments become a named line", async () => {
  const { body } = await docxParts([{ type: "attachment", attrs: { id: "f1", name: "report.pdf", kind: "pdf" } }]);
  expect(body).toContain("📎 report.pdf");
  expect(body).not.toContain("<w:drawing>");
});
