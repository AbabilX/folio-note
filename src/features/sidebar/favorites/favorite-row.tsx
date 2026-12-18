import { useState, type CSSProperties, type MouseEvent } from "react";
import type { TreeNode } from "../../../lib/types";
import { useTreeStore } from "../../../stores/tree-store";
import { useViewerStore } from "../../../stores/viewer-store";
import { PageMenu, openBeside, type MenuPoint } from "../../page-menu";
import { NodeIcon } from "../icons";
import { rowIcon } from "../tree-row/row-icon";

export function FavoriteRow({ node }: { node: TreeNode }) {
  const [menuAt, setMenuAt] = useState<MenuPoint | null>(null);
  const selected = useTreeStore((state) => state.selectedId === node.id);

  function open(event: MouseEvent) {
    const tree = useTreeStore.getState();
    if (event.altKey && node.kind !== "folder") return openBeside(node);
    if (node.kind === "page") tree.select(node.id);
    if (node.kind === "folder" && !tree.openFolders.includes(node.id)) tree.toggleFolder(node.id);
    if (node.kind === "file" && node.attachment_id) useViewerStore.getState().openById(node.attachment_id);
  }

  const classes = ["sb-row", selected && "sb-row-selected", menuAt && "sb-row-menu-open"];

  return (
    <div
      className={classes.filter(Boolean).join(" ")}
      style={{ "--depth": 0 } as CSSProperties}
      onClick={open}
      onContextMenu={(event) => {
        event.preventDefault();
        setMenuAt({ x: event.clientX, y: event.clientY });
      }}
    >
      <span className="sb-row-icon"><NodeIcon icon={rowIcon(node, false)} /></span>
      <span className="sb-row-title">{node.title || "Untitled"}</span>
      {menuAt && <PageMenu node={node} at={menuAt} onClose={() => setMenuAt(null)} />}
    </div>
  );
}
