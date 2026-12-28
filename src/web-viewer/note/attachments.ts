import type { Attachment, AttachmentKind } from "../../lib/types";
import { FILE_HOSTS } from "./file-hosts";

const LOCAL_HOST = "127.0.0.1";
const IS_DEVELOPMENT = import.meta.env.MODE === "development";
const FILE_PATH = /^\/docs\/[A-Za-z0-9][A-Za-z0-9._-]*$/;
const KINDS: AttachmentKind[] = ["image", "pdf", "sheet", "doc", "other"];
const DRAWN_IMAGES = ["image/png", "image/jpeg", "image/jpg", "image/gif", "image/webp", "image/avif"];

function isFileServer(url: URL, allowLocal: boolean): boolean {
  if (url.protocol === "https:") return FILE_HOSTS.includes(url.host);
  return allowLocal && url.protocol === "http:" && url.hostname === LOCAL_HOST;
}

export function trustedFileUrl(value: unknown, allowLocal = IS_DEVELOPMENT): string | null {
  if (typeof value !== "string" || !URL.canParse(value)) return null;
  const url = new URL(value);
  const onlyPath = !url.search && !url.hash && !url.username && !url.password;
  return isFileServer(url, allowLocal) && onlyPath && FILE_PATH.test(url.pathname) ? url.href : null;
}

function kindOf(kind: unknown, mime: string): AttachmentKind {
  const known = KINDS.find((name) => name === kind) ?? "other";
  return known === "image" && !DRAWN_IMAGES.includes(mime.toLowerCase()) ? "other" : known;
}

function readAttachment(id: string, value: unknown): Attachment | null {
  const { url, name, mime, size, kind } = (value ?? {}) as Record<string, unknown>;
  const path = trustedFileUrl(url);
  if (!path || typeof name !== "string" || typeof mime !== "string") return null;
  return { id, name, mime, size: typeof size === "number" && size > 0 ? size : 0, kind: kindOf(kind, mime), path };
}

/** A Map, not an object, so that an id like "constructor" finds nothing. */
export function readAttachments(value: unknown): Map<string, Attachment> {
  const found = new Map<string, Attachment>();
  if (!value || typeof value !== "object" || Array.isArray(value)) return found;
  for (const [id, entry] of Object.entries(value)) {
    const attachment = readAttachment(id, entry);
    if (attachment) found.set(id, attachment);
  }
  return found;
}
