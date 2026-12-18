import type { JSONContent } from "@tiptap/react";
import { fileUrl } from "../../../lib/api-notes";
import { loadAttachment } from "../../../lib/attachment-cache";
import { imageAttachmentIds } from "../model/image-attachment-ids";
import type { DocxImage, DocxImages } from "./docx-types";

const WORD_IMAGE_TYPES: Record<string, DocxImage["type"]> = {
  "image/png": "png",
  "image/jpeg": "jpg",
  "image/gif": "gif",
  "image/bmp": "bmp",
};

async function loadDocxImage(id: string): Promise<DocxImage | null> {
  const attachment = await loadAttachment(id);
  const type = WORD_IMAGE_TYPES[attachment.mime];
  if (!type) return null;
  const blob = await (await fetch(fileUrl(attachment))).blob();
  const bitmap = await createImageBitmap(blob);
  const size = { width: bitmap.width, height: bitmap.height };
  bitmap.close();
  return { data: new Uint8Array(await blob.arrayBuffer()), type, ...size };
}

export async function loadDocxImages(page: JSONContent): Promise<DocxImages> {
  const images: DocxImages = new Map();
  const ids = imageAttachmentIds(page);
  const results = await Promise.allSettled(ids.map(loadDocxImage));
  results.forEach((result, index) => {
    if (result.status === "fulfilled" && result.value) images.set(ids[index], result.value);
  });
  return images;
}
