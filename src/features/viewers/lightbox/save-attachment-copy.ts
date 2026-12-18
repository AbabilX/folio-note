import { invoke } from "@tauri-apps/api/core";
import { useToastStore } from "../../../stores/toast-store";

export async function saveAttachmentCopy(attachmentId: string) {
  try {
    const saved = await invoke<boolean>("save_attachment_copy", { attachmentId });
    if (saved) useToastStore.getState().show("Saved to your computer");
  } catch (error) {
    useToastStore.getState().show(`Could not save: ${String(error)}`);
  }
}
