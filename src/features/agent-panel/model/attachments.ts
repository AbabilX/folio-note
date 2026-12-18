import type { PromptSupport } from "./agent-types";

export type AttachmentKind = "image" | "pdf" | "text";

export interface PromptAttachment {
  id: string;
  kind: AttachmentKind;
  name: string;
  media_type: string;
  data: string;
  size: number;
  lines?: number;
  thumbnail?: string;
}

export interface AttachmentSummary {
  kind: AttachmentKind;
  name: string;
  size: number;
  lines?: number;
  thumbnail?: string;
  preview?: string;
}

export const MAX_ATTACHMENTS = 10;
export const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
export const MAX_PDF_BYTES = 20 * 1024 * 1024;
export const MAX_TOTAL_BYTES = 24 * 1024 * 1024;
export const MAX_PASTED_CHARS = 200_000;
export const LARGE_PASTE_LINES = 30;
export const LARGE_PASTE_CHARS = 2000;
export const ATTACHMENTS_ONLY_ASK = "Please look at the attached files.";
export const ACCEPTED_FILES = ".pdf,.png,.jpg,.jpeg,.gif,.webp,application/pdf,image/png,image/jpeg,image/gif,image/webp";

function startsWith(head: Uint8Array, expected: number[], at = 0): boolean {
  return expected.every((value, index) => head[at + index] === value);
}

const ascii = (word: string) => Array.from(word, (letter) => letter.charCodeAt(0));

export function mediaTypeOf(head: Uint8Array): string | null {
  if (startsWith(head, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) return "image/png";
  if (startsWith(head, [0xff, 0xd8, 0xff])) return "image/jpeg";
  if (startsWith(head, ascii("GIF87a")) || startsWith(head, ascii("GIF89a"))) return "image/gif";
  if (startsWith(head, ascii("RIFF")) && startsWith(head, ascii("WEBP"), 8)) return "image/webp";
  if (startsWith(head, ascii("%PDF-"))) return "application/pdf";
  return null;
}

export function formatSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${Math.round((bytes / (1024 * 1024)) * 10) / 10} MB`;
}

export function addProblem(current: PromptAttachment[], next: PromptAttachment): string | null {
  if (current.length >= MAX_ATTACHMENTS) return `Attach at most ${MAX_ATTACHMENTS} files to one message.`;
  if (next.kind === "image" && next.size > MAX_IMAGE_BYTES) return `${next.name} is larger than 5 MB.`;
  if (next.kind === "pdf" && next.size > MAX_PDF_BYTES) return `${next.name} is larger than 20 MB.`;
  if (next.kind === "text" && next.data.length > MAX_PASTED_CHARS) return "This paste is too long. Attach it as a file instead.";
  const total = current.reduce((sum, item) => sum + item.size, next.size);
  if (total > MAX_TOTAL_BYTES) return "These attachments are larger than 24 MB together.";
  return null;
}

export function lineCount(text: string): number {
  if (!text) return 0;
  return text.replace(/\n$/, "").split("\n").length;
}

export function isLargePaste(text: string): boolean {
  return text.length > LARGE_PASTE_CHARS || lineCount(text) > LARGE_PASTE_LINES;
}

export function pastedText(text: string): PromptAttachment {
  const size = new TextEncoder().encode(text).length;
  return { id: crypto.randomUUID(), kind: "text", name: "Pasted text", media_type: "text/plain", data: text, size, lines: lineCount(text) };
}

export function sendProblem(attachments: PromptAttachment[], support: PromptSupport | undefined): string | null {
  const has = (kind: AttachmentKind) => attachments.some((item) => item.kind === kind);
  if (has("image") && !support?.images) return "This agent cannot read images. Remove them or switch to an agent that can.";
  if (has("pdf") && !support?.pdfs) return "This agent cannot read PDF files. Remove them or switch to an agent that can.";
  return null;
}

export type WireAttachment = Pick<PromptAttachment, "kind" | "name" | "media_type" | "data">;

export function toWire(attachments: PromptAttachment[]): WireAttachment[] {
  return attachments.map(({ kind, name, media_type, data }) => ({ kind, name, media_type, data }));
}

export function attachmentSummary(item: PromptAttachment): AttachmentSummary {
  const summary: AttachmentSummary = { kind: item.kind, name: item.name, size: item.size };
  if (item.lines !== undefined) summary.lines = item.lines;
  if (item.thumbnail) summary.thumbnail = item.thumbnail;
  if (item.kind === "text") summary.preview = item.data.slice(0, 500);
  return summary;
}
