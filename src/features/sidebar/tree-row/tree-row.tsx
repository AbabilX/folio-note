import { useState, type CSSProperties } from "react";
import type { TreeNode } from "../../../lib/types";
import { useTreeStore } from "../../../stores/tree-store";
import { useViewerStore } from "../../../stores/viewer-store";
import { useRowDrop } from "../drag-drop/use-row-drop";
import { Icon, NodeIcon } from "../icons";
import type { MenuPoint } from "../row-menu/popup-menu";
import { RowMenu } from "../row-menu/row-menu";
import { RenameInput } from "./rename-input";
import { rowIcon } from "./row-icon";

interface TreeRowProps {
  node: TreeNode;
  depth: number;
  hasChildren: boolean;
  isOpen: boolean;
}

export function TreeRow({ node, depth, hasChildren, isOpen }: TreeRowProps) {
  const [renaming, setRenaming] = useState(false);
  const [menuAt, setMenuAt] = useState<MenuPoint | null>(null);
  const selected = useTreeStore((state) => state.selectedId === node.id);
  const { select, toggleFolder, create, rename } = useTreeStore.getState();
  const { hover, dragProps } = useRowDrop(node);

  function open() {
    if (node.kind === "page") select(node.id);
    if (node.kind === "folder") toggleFolder(node.id);
    if (node.kind === "file" && node.attachment_id) useViewerStore.getState().openById(node.attachment_id);
  }

  function finishRename(title: string | null) {
    setRenaming(false);
    if (title) rename(node.id, title, node.icon);
  }

  const classes = ["sb-row", selected && "sb-row-selected", menuAt && "sb-row-menu-open", hover && `sb-drop-${hover}`];

  return (
    <div
      className={classes.filter(Boolean).join(" ")}
      style={{ "--depth": depth } as CSSProperties}
      onClick={open}
      onDoubleClick={() => node.kind !== "file" && setRenaming(true)}
      onContextMenu={(event) => {
        event.preventDefault();
        setMenuAt({ x: event.clientX, y: event.clientY });
      }}
      {...dragProps}
      draggable={!renaming}
    >
      <button
        className={`sb-chevron${isOpen ? " sb-chevron-open" : ""}`}
        style={{ visibility: hasChildren ? "visible" : "hidden" }}
        onClick={(event) => {
          event.stopPropagation();
          toggleFolder(node.id);
        }}
        aria-label={isOpen ? "Collapse" : "Expand"}
      >
        <Icon name="chevron" size={12} />
      </button>
      <span className="sb-row-icon"><NodeIcon icon={rowIcon(node, isOpen)} /></span>
      {renaming ? (
        <RenameInput initial={node.title} onDone={finishRename} />
      ) : (
        <span className="sb-row-title">{node.title || "Untitled"}</span>
      )}
      <span className="sb-row-actions" onClick={(event) => event.stopPropagation()}>
        {node.kind !== "file" && (
          <button className="sb-icon-button" title="New page inside" onClick={() => create(node.id, "page", "Untitled")}>
            <Icon name="plus" size={13} />
          </button>
        )}
        <button className="sb-icon-button" title="More" onClick={(event) => {
          const box = event.currentTarget.getBoundingClientRect();
          setMenuAt({ x: box.left, y: box.bottom + 4 });
        }}>
          <Icon name="more" size={13} />
        </button>
      </span>
      {menuAt && <RowMenu node={node} at={menuAt} onRename={() => setRenaming(true)} onClose={() => setMenuAt(null)} />}
    </div>
  );
}
