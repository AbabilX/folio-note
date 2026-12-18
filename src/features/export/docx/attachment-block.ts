import type { JSONContent } from "@tiptap/react";
import { AlignmentType, ImageRun, Paragraph, TextRun } from "docx";
import { cleanCaption, validAlign, validWidth } from "../../editor/attachment-node/attachment-markdown";
import type { BlockContext, DocxImage } from "./docx-types";

const MAX_IMAGE_WIDTH = 600;

const ALIGNMENT = {
  left: AlignmentType.LEFT,
  center: AlignmentType.CENTER,
  right: AlignmentType.RIGHT,
};

export function fitImage(image: Pick<DocxImage, "width" | "height">, chosenWidth?: number | null) {
  const targetWidth = Math.min(chosenWidth ?? image.width, MAX_IMAGE_WIDTH);
  const scale = targetWidth / Math.max(image.width, 1);
  return { width: Math.round(image.width * scale), height: Math.round(image.height * scale) };
}

export function attachmentBlock(node: JSONContent, context: BlockContext): Paragraph[] {
  const name = String(node.attrs?.name ?? "file");
  const image = context.images.get(String(node.attrs?.id ?? ""));
  if (!image) return [new Paragraph({ children: [new TextRun(`📎 ${name}`)] })];
  const alignment = ALIGNMENT[validAlign(node.attrs?.align) ?? "left"];
  const caption = cleanCaption(node.attrs?.caption);
  const picture = new ImageRun({
    type: image.type,
    data: image.data,
    transformation: fitImage(image, validWidth(node.attrs?.width)),
    altText: { name, description: caption ?? name, title: name },
  });
  const blocks = [new Paragraph({ alignment, children: [picture] })];
  if (caption) blocks.push(new Paragraph({ alignment, children: [new TextRun({ text: caption, italics: true, size: 18 })] }));
  return blocks;
}
