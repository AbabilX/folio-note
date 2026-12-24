import { Plugin, PluginKey } from "@tiptap/pm/state";
import { EditorContent, useEditor } from "@tiptap/react";
import { useEffect, useState } from "react";
import { replaceContentOutsideHistory } from "../../editor/hooks/load-content";
import { buildExtensions } from "../../editor/editor-extensions";
import { changeDecorations } from "./changes/change-decorations";
import type { ChangeMark } from "./changes/version-diff";

const changesKey = new PluginKey("versionChanges");

export function VersionPreview({ content, marks }: { content: string; marks?: ChangeMark[] }) {
  const [extensions] = useState(() => buildExtensions(() => {}));
  const editor = useEditor({ extensions, editable: false });

  useEffect(() => {
    if (editor.isDestroyed) return;
    editor.unregisterPlugin(changesKey);
    replaceContentOutsideHistory(editor, content);
    if (!marks?.length) return;
    const decorations = changeDecorations(editor.state.doc, marks);
    editor.registerPlugin(new Plugin({ key: changesKey, props: { decorations: () => decorations } }));
  }, [editor, content, marks]);

  return <EditorContent editor={editor} className="page-body pm-history-body" />;
}
