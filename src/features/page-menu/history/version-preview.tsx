import { EditorContent, useEditor } from "@tiptap/react";
import { useEffect, useState } from "react";
import { parsePageContent } from "../../editor/content/parse-page-content";
import { buildExtensions } from "../../editor/editor-extensions";

export function VersionPreview({ content }: { content: string }) {
  const [extensions] = useState(() => buildExtensions(() => {}));
  const editor = useEditor({ extensions, editable: false });

  useEffect(() => {
    if (!editor.isDestroyed) editor.commands.setContent(parsePageContent(content) ?? "", { emitUpdate: false });
  }, [editor, content]);

  return <EditorContent editor={editor} className="page-body pm-history-body" />;
}
