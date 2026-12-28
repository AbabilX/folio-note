import type { AnyExtension } from "@tiptap/core";
import { rememberAttachment } from "../lib/attachment-cache";
import type { ProblemReason } from "./messages/host-messages";
import { readNote, type SharedNote } from "./note/read-note";
import { fitsSchema, loadViewerExtensions } from "./page/viewer-extensions";

export interface OpenNote {
  note: SharedNote;
  extensions: AnyExtension[];
}

export async function openNote(value: unknown): Promise<OpenNote | { reason: ProblemReason }> {
  const result = readNote(value);
  if ("reason" in result) return result;
  const extensions = await loadViewerExtensions(result.note.doc);
  if (!fitsSchema(result.note.doc, extensions)) return { reason: "invalid" };
  result.note.attachments.forEach(rememberAttachment);
  return { note: result.note, extensions };
}
