import { mediaTypeOf } from "../../features/editor/media-block/media-type";
import type { Attachment } from "../../lib/types";

export type FileShape = "lost" | "picture" | "audio" | "video" | "card";

/** "image" is only ever a picture type the browser draws safely (note/attachments.ts). */
export function fileShape(file: Attachment | null): FileShape {
  if (!file) return "lost";
  if (file.kind === "image") return "picture";
  return mediaTypeOf(file.name) ?? "card";
}

export const shownTitle = (title: string) => (title.trim() ? title : "Untitled");
