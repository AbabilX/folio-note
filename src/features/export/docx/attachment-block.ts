import type { JSONContent } from "@tiptap/react";
import { ImageRun, Paragraph, TextRun } from "docx";
import type { BlockContext, DocxImage } from "./docx-types";

const MAX_IMAGE_WIDTH = 600;

export function fitImage(image: Pick<DocxImage, "width" | "height">) {
  const scale = Math.min(1, MAX_IMAGE_WIDTH / Math.max(image.width, 1));
  return { width: Math.round(image.width * scale), height: Math.round(image.height * scale) };
}

export function attachmentBlock(node: JSONContent, context: BlockContext): Paragraph[] {
  const name = String(node.attrs?.name ?? "file");
  const image = context.images.get(String(node.attrs?.id ?? ""));
  if (!image) return [new Paragraph({ children: [new TextRun(`📎 ${name}`)] })];
  const picture = new ImageRun({
    type: image.type,
    data: image.data,
    transformation: fitImage(image),
    altText: { name, description: name, title: name },
  });
  return [new Paragraph({ children: [picture] })];
}
