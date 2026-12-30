import type { ProblemReason } from "../messages/host-messages";
import { readAttachments } from "./attachments";
import { readFolder, type SharedFolder } from "./read-folder";
import { readPage, type SharedNote } from "./read-page";

export type { SharedFolder, SharedNote };

const PAGE_FORMAT = 1;
const FOLDER_FORMAT = 2;

/** The newest share format this viewer can draw. */
export const NOTE_FORMAT = FOLDER_FORMAT;

const ENVELOPE_VERSION = 1;

type ReadResult = { note: SharedNote } | { folder: SharedFolder } | { reason: ProblemReason };

const INVALID: ReadResult = { reason: "invalid" };

const isNewer = (value: unknown, known: number) => Number.isInteger(value) && Number(value) > known;

export function readNote(value: unknown): ReadResult {
  const { v, kind, format, title, page, folder, attachments } = (value ?? {}) as Record<string, unknown>;
  if (kind !== "folio") return INVALID;
  if (isNewer(v, ENVELOPE_VERSION) || isNewer(format, NOTE_FORMAT)) return { reason: "newer-format" };
  if (v !== ENVELOPE_VERSION) return INVALID;

  const files = readAttachments(attachments);
  if (format === PAGE_FORMAT) {
    const note = readPage(title, page, files);
    return note ? { note } : INVALID;
  }
  if (format !== FOLDER_FORMAT) return INVALID;
  const read = readFolder(title, folder, files);
  return read ? { folder: read } : INVALID;
}
