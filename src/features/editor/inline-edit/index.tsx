import type { Editor } from "@tiptap/react";
import { useEffect } from "react";
import { useShortcut } from "../../../lib/shortcuts/use-shortcut";
import { inlineEditKey, inlineEditPlugin } from "./editor/target-plugin";
import { EditBox } from "./edit-box";
import { useInlineEdit } from "./use-inline-edit";
import "./inline-edit.css";

function useTargetPlugin(editor: Editor) {
  useEffect(() => {
    if (editor.isDestroyed) return;
    editor.registerPlugin(inlineEditPlugin());
    return () => {
      if (!editor.isDestroyed) editor.unregisterPlugin(inlineEditKey);
    };
  }, [editor]);
}

export function InlineEdit({ editor, pageId }: { editor: Editor; pageId: number }) {
  const api = useInlineEdit(editor, pageId);
  useTargetPlugin(editor);
  useShortcut("inline-ai-edit", () => (api.edit ? false : api.open()));
  return api.edit ? <EditBox editor={editor} api={api} /> : null;
}
