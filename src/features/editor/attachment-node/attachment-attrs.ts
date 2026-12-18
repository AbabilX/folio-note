import type { Attachment, AttachmentKind } from "../../../lib/types";
import type { ImageAlign } from "./attachment-markdown";

export interface AttachmentAttrs {
  id: string;
  name: string;
  kind: AttachmentKind;
  mime: string;
  size: number;
  width?: number | null;
  align?: ImageAlign | null;
  caption?: string | null;
}

export function attachmentAttrs(attachment: Attachment): AttachmentAttrs {
  const { id, name, kind, mime, size } = attachment;
  return { id, name, kind, mime, size };
}
