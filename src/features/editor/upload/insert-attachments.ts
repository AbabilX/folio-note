import type { Editor } from "@tiptap/react";
import type { Attachment } from "../../../lib/types";
import { attachmentAttrs } from "../attachment-node/attachment-attrs";

export function insertAttachments(editor: Editor, attachments: Attachment[], position?: number) {
  if (attachments.length === 0) return;
  if (position !== undefined) editor.commands.setTextSelection(position);
  const blocks = attachments.map((attachment) => ({ type: "attachment", attrs: attachmentAttrs(attachment) }));
  editor.chain().focus().insertContent(blocks).run();
}
