import { EditorContent, useEditor } from "@tiptap/react";
import { useEffect, useState } from "react";
import { replaceContentOutsideHistory } from "../../editor/hooks/load-content";
import { buildExtensions } from "../../editor/editor-extensions";

export function VersionPreview({ content }: { content: string }) {
  const [extensions] = useState(() => buildExtensions(() => {}));
  const editor = useEditor({ extensions, editable: false });

  useEffect(() => {
    if (!editor.isDestroyed) replaceContentOutsideHistory(editor, content);
  }, [editor, content]);

  return <EditorContent editor={editor} className="page-body pm-history-body" />;
}
