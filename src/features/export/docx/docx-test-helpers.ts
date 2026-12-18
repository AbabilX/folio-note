import type { JSONContent } from "@tiptap/react";
import { strFromU8, unzipSync } from "fflate";
import { buildDocx } from "./docx-file";
import type { DocxImages } from "./docx-types";

export async function docxParts(content: JSONContent[], title = "", images: DocxImages = new Map()) {
  const bytes = await buildDocx({ type: "doc", content }, title, images);
  const files = unzipSync(bytes);
  const read = (name: string) => (files[name] ? strFromU8(files[name]) : "");
  return {
    body: read("word/document.xml"),
    styles: read("word/styles.xml"),
    links: read("word/_rels/document.xml.rels"),
    numbering: read("word/numbering.xml"),
    names: Object.keys(files),
  };
}

export const text = (value: string, marks: JSONContent["marks"] = []): JSONContent => ({ type: "text", text: value, marks });
export const paragraph = (...content: JSONContent[]): JSONContent => ({ type: "paragraph", content });
