import type { Editor } from "@tiptap/react";
import { useTreeStore } from "../../../stores/tree-store";
import type { SaveStatus } from "../hooks/save-scheduler";
import { Breadcrumb } from "./breadcrumb";
import { HeaderButtons } from "./header-buttons";
import { PageMenuButton } from "./page-menu-button";
import "./page-header.css";

interface PageHeaderProps {
  editor: Editor;
  pageId: number;
  status: SaveStatus;
}

export function PageHeader({ editor, pageId, status }: PageHeaderProps) {
  const node = useTreeStore((state) => state.nodes.find((item) => item.id === pageId));
  if (!node) return <div className="ph" />;

  return (
    <div className="ph">
      <Breadcrumb pageId={pageId} />
      <div className="ph-actions">
        <HeaderButtons node={node} status={status} />
        <PageMenuButton node={node} editor={editor} />
      </div>
    </div>
  );
}
