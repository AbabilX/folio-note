import { useEditorState, type Editor } from "@tiptap/react";
import { createPortal } from "react-dom";
import { hostOf } from "./block-hosts";
import { databaseBlocks } from "./database-block-plugin";
import { DatabasePicker } from "./database-picker";
import { InlineDatabase } from "./inline-database";
import { viewChoiceTransaction } from "./view-choice";

function keepView(editor: Editor, key: string, viewId: number) {
  const transaction = editor.isEditable ? viewChoiceTransaction(editor.state, key, viewId) : null;
  if (transaction) editor.view.dispatch(transaction);
}

export function DatabaseBlocks({ editor, pageId }: { editor: Editor; pageId: number }) {
  const blocks = useEditorState({ editor, selector: ({ editor: current }) => databaseBlocks(current.state) });
  return (
    <>
      {blocks.map((block) =>
        createPortal(<InlineDatabase block={block} pageId={pageId} onView={(viewId) => keepView(editor, block.key, viewId)} />, hostOf(editor, block.key), block.key),
      )}
      <DatabasePicker editor={editor} pageId={pageId} />
    </>
  );
}
