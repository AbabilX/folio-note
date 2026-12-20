import type { Editor } from "@tiptap/react";
import type { ReactNode } from "react";
import { createPortal } from "react-dom";
import type { TreeNode } from "../../../lib/types";
import { useTreeStore } from "../../../stores/tree-store";
import { JournalNav } from "../../daily-note";
import { useHeaderPlacement } from "../../split-view/header/use-header-placement";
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

interface HeaderPartsProps {
  editor: Editor;
  node: TreeNode;
  status: SaveStatus;
  trailing?: ReactNode;
}

function HeaderParts({ editor, node, status, trailing }: HeaderPartsProps) {
  return (
    <>
      <Breadcrumb pageId={node.id} />
      <div className="ph-actions">
        <JournalNav node={node} />
        <HeaderButtons node={node} status={status} />
        <PageMenuButton node={node} editor={editor} />
        {trailing}
      </div>
    </>
  );
}

export function PageHeader({ editor, pageId, status, leading, trailing }: PageHeaderProps) {
  const node = useTreeStore((state) => state.nodes.find((item) => item.id === pageId));
  const placement = useHeaderPlacement();
  const className = trailing ? "ph ph-window" : "ph";
  if (placement.kind === "hidden") return null;
  if (placement.kind === "shared") return node ? createPortal(<HeaderParts editor={editor} node={node} status={status} />, placement.slot) : null;
  if (!node) return <div className={className} data-tauri-drag-region />;

  return (
    <div className={className} data-tauri-drag-region>
      {leading}
      <HeaderParts editor={editor} node={node} status={status} trailing={trailing} />
    </div>
  );
}
