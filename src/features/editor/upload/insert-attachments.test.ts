import { describe, expect, test } from "bun:test";
import type { Attachment } from "../../../lib/types";
import { blockTypes, headlessEditor, paragraph } from "../table/headless-editor";
import { insertAttachments } from "./insert-attachments";

const made = (name: string, kind: Attachment["kind"] = "file"): Attachment => ({ id: name, name, mime: "x/y", size: 1, kind, path: `/p/${name}` });

function attachmentNames(editor: ReturnType<typeof headlessEditor>) {
  const names: string[] = [];
  editor.state.doc.forEach((node) => node.type.name === "attachment" && names.push(String(node.attrs.name)));
  return names;
}

describe("insertAttachments", () => {
  test("inserts every attachment, in order", () => {
    const editor = headlessEditor(paragraph());
    insertAttachments(editor, [made("a.png", "image"), made("b.pdf"), made("c.zip")]);
    expect(attachmentNames(editor)).toEqual(["a.png", "b.pdf", "c.zip"]);
  });

  test("inserts at a drop position and keeps surrounding text", () => {
    const editor = headlessEditor(paragraph("one"), paragraph("two"));
    const position = editor.state.doc.child(0).nodeSize - 1;
    insertAttachments(editor, [made("a"), made("b")], position);
    expect(blockTypes(editor)).toEqual(["paragraph", "attachment", "attachment", "paragraph"]);
  });

  test("does nothing for an empty list", () => {
    const editor = headlessEditor(paragraph("keep"));
    insertAttachments(editor, []);
    expect(blockTypes(editor)).toEqual(["paragraph"]);
  });
});
