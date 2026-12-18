import { expect, test } from "bun:test";
import { imageAttachmentIds } from "./image-attachment-ids";

test("finds image attachments anywhere in the page, once each", () => {
  const image = (id: string) => ({ type: "attachment", attrs: { id, kind: "image" } });
  const page = {
    type: "doc",
    content: [
      image("a"),
      { type: "attachment", attrs: { id: "b", kind: "pdf" } },
      { type: "blockquote", content: [image("c"), image("a")] },
      { type: "attachment", attrs: { kind: "image" } },
    ],
  };
  expect(imageAttachmentIds(page)).toEqual(["a", "c"]);
});
