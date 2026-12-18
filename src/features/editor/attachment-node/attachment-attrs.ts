import type { Attachment, AttachmentKind } from "../../../lib/types";

export interface AttachmentAttrs {
  id: string;
  name: string;
  kind: AttachmentKind;
  mime: string;
  size: number;
}

export function attachmentAttrs(attachment: Attachment): AttachmentAttrs {
  const { id, name, kind, mime, size } = attachment;
  return { id, name, kind, mime, size };
}
