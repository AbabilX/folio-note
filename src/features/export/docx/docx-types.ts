import type { JSONContent } from "@tiptap/react";
import type { Paragraph, Table } from "docx";

export interface DocxImage {
  data: Uint8Array;
  type: "png" | "jpg" | "gif" | "bmp";
  width: number;
  height: number;
}

export type DocxImages = Map<string, DocxImage>;

export type DocxBlock = Paragraph | Table;

export interface BlockContext {
  images: DocxImages;
  level: number;
  quoted: boolean;
  align?: "left" | "center" | "right";
  nextListNumber: () => number;
  renderBlock: (node: JSONContent, context: BlockContext) => DocxBlock[];
}
