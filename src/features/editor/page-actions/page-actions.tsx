import type { Editor } from "@tiptap/react";
import { useTreeStore } from "../../../stores/tree-store";
import type { SaveStatus } from "../hooks/save-scheduler";
import { copyAsMarkdown, exportMarkdown } from "../markdown/markdown-actions";
import { saveLabel } from "./save-label";

interface PageActionsProps {
  editor: Editor;
  pageId: number;
  status: SaveStatus;
}

export function PageActions({ editor, pageId, status }: PageActionsProps) {
  const title = useTreeStore((state) => state.nodes.find((node) => node.id === pageId)?.title ?? "");

  return (
    <div className="page-actions">
      <span className="save-status" data-status={status}>
        {saveLabel(status)}
      </span>
      <button className="page-action" onClick={() => copyAsMarkdown(editor, title)}>
        Copy as Markdown
      </button>
      <button className="page-action" onClick={() => exportMarkdown(editor, title)}>
        Export .md
      </button>
    </div>
  );
}
