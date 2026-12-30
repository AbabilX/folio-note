import type { OpenItem } from "../open-note";
import { NoteTop } from "../page/note-top";
import { OpenedFile } from "../page/opened-file";
import { FileBody } from "./file-body";

export function FileItem({ title, icon, file }: Extract<OpenItem, { kind: "file" }>) {
  return (
    <main className="page-editor page-editor-locked fv-page">
      <NoteTop title={title} icon={icon}>
        <FileBody file={file} />
      </NoteTop>
      <OpenedFile />
    </main>
  );
}
