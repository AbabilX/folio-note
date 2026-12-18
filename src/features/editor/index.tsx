import { EditorContent } from "@tiptap/react";
import { useRef } from "react";
import { TextBubbleMenu } from "./bubble-menu/text-bubble-menu";
import { usePageEditor } from "./hooks/use-page-editor";
import { PageActions } from "./page-actions/page-actions";
import { PageTitle } from "./page-title/page-title";
import { SlashMenu } from "./slash-menu/slash-menu";
import { insertFiles } from "./upload/insert-files";
import { useFilePicker } from "./upload/use-file-picker";
import "./editor.css";
import "./editor-content.css";
import "./editor-menus.css";

function PageEditorBody({ pageId }: { pageId: number }) {
  const pickFileRef = useRef<(accept: string) => void>(() => {});
  const { editor, status } = usePageEditor(pageId, (accept) => pickFileRef.current(accept));
  const { pickFile, inputProps } = useFilePicker((files) => insertFiles(editor, files));
  pickFileRef.current = pickFile;

  return (
    <div className="page-editor">
      <PageActions editor={editor} pageId={pageId} status={status} />
      <div className="page-column">
        <PageTitle pageId={pageId} onEnter={() => editor.chain().focus("start").run()} />
        <EditorContent editor={editor} className="page-body" />
      </div>
      <TextBubbleMenu editor={editor} />
      <SlashMenu editor={editor} />
      <input {...inputProps} />
    </div>
  );
}

export function PageEditor({ pageId }: { pageId: number }) {
  return <PageEditorBody key={pageId} pageId={pageId} />;
}
