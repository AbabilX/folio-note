import type { Editor } from "@tiptap/react";
import { fractionOf } from "../../../components/liquid-fill";
import { notes } from "../../../lib/api-notes";
import { rememberAttachment } from "../../../lib/attachment-cache";
import type { Attachment } from "../../../lib/types";
import { useToastStore } from "../../../stores/toast-store";
import { insertAttachments } from "./insert-attachments";
import { splitByLimits } from "./upload-limits";

type SaveFile = (file: File) => Promise<Attachment>;

function uploadingMessage(files: File[]) {
  return files.length === 1 ? `Uploading ${files[0].name}…` : `Uploading ${files.length} files…`;
}

function failureMessage(names: string[]) {
  const listed = names.slice(0, 3).join(", ");
  const more = names.length > 3 ? ` and ${names.length - 3} more` : "";
  return `Could not add ${listed}${more}`;
}

async function saveAll(files: File[], save: SaveFile) {
  const saved: Attachment[] = [];
  const failed: string[] = [];
  const toast = useToastStore.getState();
  for (const [index, file] of files.entries()) {
    if (files.length > 1) toast.setProgress(fractionOf(index, files.length));
    try {
      const attachment = await save(file);
      rememberAttachment(attachment);
      saved.push(attachment);
    } catch {
      failed.push(file.name);
    }
  }
  return { saved, failed };
}

export async function insertFiles(editor: Editor, files: File[], position?: number, save: SaveFile = notes.saveAttachment) {
  if (files.length === 0) return;
  const toast = useToastStore.getState();
  const { accepted, skipped } = splitByLimits(files);
  if (accepted.length > 0) toast.showWorking(uploadingMessage(accepted));
  const { saved, failed } = await saveAll(accepted, save);
  if (!editor.isDestroyed) insertAttachments(editor, saved, position);
  const problems = [...skipped, ...failed];
  if (problems.length > 0) toast.show(failureMessage(problems));
  else toast.hide();
}
