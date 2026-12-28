import type { JSONContent } from "@tiptap/core";
import { parseLayout, type PageLayout } from "../../features/page-menu/model/page-layout";
import type { Attachment } from "../../lib/types";
import type { ProblemReason } from "../messages/host-messages";
import { readAttachments } from "./attachments";
import { cleanDocument } from "./clean-document";

/** The newest share format this viewer can draw. */
export const NOTE_FORMAT = 1;

const ENVELOPE_VERSION = 1;
const LONGEST_TITLE = 10_000;
const LONGEST_ICON = 100;

export interface SharedNote {
  title: string;
  icon: string;
  layout: PageLayout;
  doc: JSONContent;
  attachments: Map<string, Attachment>;
}

type ReadResult = { note: SharedNote } | { reason: ProblemReason };

const INVALID: ReadResult = { reason: "invalid" };

const isShortText = (value: unknown, longest: number): value is string => typeof value === "string" && value.length <= longest;
const isNewer = (value: unknown, known: number) => Number.isInteger(value) && Number(value) > known;

export function readNote(value: unknown): ReadResult {
  const { v, kind, format, title, page, attachments } = (value ?? {}) as Record<string, unknown>;
  if (kind !== "folio") return INVALID;
  if (isNewer(v, ENVELOPE_VERSION) || isNewer(format, NOTE_FORMAT)) return { reason: "newer-format" };
  if (v !== ENVELOPE_VERSION || format !== NOTE_FORMAT) return INVALID;

  const { icon, layout, doc } = (page ?? {}) as Record<string, unknown>;
  if (!isShortText(title, LONGEST_TITLE) || !isShortText(icon, LONGEST_ICON)) return INVALID;
  const files = readAttachments(attachments);
  const cleaned = cleanDocument(doc, files);
  if (!cleaned) return INVALID;
  return { note: { title, icon, layout: parseLayout(JSON.stringify(layout) ?? ""), doc: cleaned, attachments: files } };
}
