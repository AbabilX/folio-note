import { EditorContent, useEditor } from "@tiptap/react";
import { useLayoutEffect, useMemo, type CSSProperties, type MouseEvent } from "react";
import { layoutVariables } from "../../features/page-menu/model/page-layout";
import type { OpenNote } from "../open-note";
import { NoteTop } from "./note-top";
import { OpenedFile } from "./opened-file";
import { parkSelection } from "./still-selection";

interface NotePageProps extends OpenNote {
  onShown: () => void;
}

/** Keeps the browser's own menu: Folio's file menu saves through the app. */
const keepBrowserMenu = (event: MouseEvent) => event.stopPropagation();

export function NotePage({ note, extensions, onShown }: NotePageProps) {
  const style = useMemo(() => layoutVariables(note.layout) as CSSProperties, [note]);
  const editor = useEditor({
    extensions,
    content: note.doc,
    editable: false,
    editorProps: { attributes: { role: "document", "aria-label": note.title || "Untitled" } },
  });

  useLayoutEffect(() => {
    parkSelection(editor);
    onShown();
  }, [editor]);

  return (
    <main className="page-editor page-editor-locked fv-page" style={style} onContextMenuCapture={keepBrowserMenu}>
      <NoteTop title={note.title} icon={note.icon} cover={note.layout.cover}>
        <EditorContent editor={editor} className="page-body" />
      </NoteTop>
      <OpenedFile />
    </main>
  );
}
