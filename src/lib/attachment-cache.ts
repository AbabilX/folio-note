import { notes } from "../../../lib/api-notes";
import type { Attachment } from "../../../lib/types";

const loaded = new Map<string, Promise<Attachment>>();

export function rememberAttachment(attachment: Attachment) {
  loaded.set(attachment.id, Promise.resolve(attachment));
}

export function loadAttachment(id: string): Promise<Attachment> {
  const cached = loaded.get(id);
  if (cached) return cached;
  const request = notes.getAttachment(id);
  loaded.set(id, request);
  request.catch(() => loaded.delete(id));
  return request;
}
