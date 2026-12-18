import type { Editor } from "@tiptap/react";
import type { ReactNode } from "react";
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
  leading?: ReactNode;
  trailing?: ReactNode;
}

export function PageHeader({ editor, pageId, status, leading, trailing }: PageHeaderProps) {
  const node = useTreeStore((state) => state.nodes.find((item) => item.id === pageId));
  const className = trailing ? "ph ph-window" : "ph";
  if (!node) return <div className={className} data-tauri-drag-region />;

  return (
    <div className={className} data-tauri-drag-region>
      {leading}
      <Breadcrumb pageId={pageId} />
      <div className="ph-actions">
        <HeaderButtons node={node} status={status} />
        <PageMenuButton node={node} editor={editor} />
        {trailing}
      </div>
    </div>
  );
}
