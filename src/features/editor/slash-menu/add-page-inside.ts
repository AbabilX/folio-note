import type { Editor } from "@tiptap/core";
import { notes } from "../../../lib/api-notes";
import { useToastStore } from "../../../stores/toast-store";
import { useTreeStore } from "../../../stores/tree-store";
import { openNode } from "../../quick-switcher/open-node";
import { mentionNodes } from "../page-mention/insert-mention";
import { pageSpaceId } from "../page-properties/page-space-id";

export async function addPageInside(editor: Editor, pageId: number) {
  const spaceId = pageSpaceId(useTreeStore.getState(), pageId);
  if (spaceId === null) return;
  try {
    const page = await notes.createNode(spaceId, pageId, "page", "Untitled");
    if (editor.isEditable) editor.commands.insertContent(mentionNodes(page));
    await useTreeStore.getState().load(spaceId);
    openNode(page, false);
  } catch (error) {
    useToastStore.getState().show(String(error));
  }
}
