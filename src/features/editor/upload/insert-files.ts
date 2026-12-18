import type { Editor } from "@tiptap/react";
import { notes } from "../../../lib/api-notes";
import { useToastStore } from "../../../stores/toast-store";
import { attachmentAttrs } from "../attachment-node/attachment-attrs";
import { rememberAttachment } from "../attachment-node/attachment-cache";

function uploadingMessage(files: File[]) {
  return files.length === 1 ? `Uploading ${files[0].name}…` : `Uploading ${files.length} files…`;
}

export async function insertFiles(editor: Editor, files: File[], position?: number) {
  if (files.length === 0) return;
  const toast = useToastStore.getState();
  toast.show(uploadingMessage(files));
  if (position !== undefined) editor.commands.setTextSelection(position);
  let failed = false;

  for (const file of files) {
    try {
      const attachment = await notes.saveAttachment(file);
      rememberAttachment(attachment);
      if (editor.isDestroyed) return;
      editor.chain().focus().insertContent({ type: "attachment", attrs: attachmentAttrs(attachment) }).run();
    } catch (error) {
      failed = true;
      toast.show(`Could not add ${file.name}: ${String(error)}`);
    }
  }

  if (!failed) toast.hide();
}
