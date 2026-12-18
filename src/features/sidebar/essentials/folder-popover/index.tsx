import { ArrowLeft01Icon, ArrowRight01Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { useState, type MouseEvent } from "react";
import type { PopupAnchor } from "../../../../lib/popup-position/place-popup";
import type { TreeNode } from "../../../../lib/types";
import { useTreeStore } from "../../../../stores/tree-store";
import { MenuFrame } from "../../../page-menu/menu/menu-frame";
import { openNode } from "../../../quick-switcher/open-node";
import { NodeIcon } from "../../icons";
import { rowIcon } from "../../tree-row/row-icon";
import { childrenOf } from "./folder-children";

interface FolderPopoverProps {
  folder: TreeNode;
  anchor: PopupAnchor;
  onClose: () => void;
}

function ChildRow({ node, onPick }: { node: TreeNode; onPick: (event: MouseEvent) => void }) {
  return (
    <button className="pm-row" role="menuitem" onClick={onPick}>
      <span className="pm-row-icon">
        <NodeIcon icon={rowIcon(node, false)} size={16} emojiClassName="es-folder-emoji" />
      </span>
      <span className="pm-row-label">{node.title || "Untitled"}</span>
      {node.kind === "folder" && <HugeiconsIcon className="pm-row-mark" icon={ArrowRight01Icon} size={14} strokeWidth={1.8} />}
    </button>
  );
}

export function FolderPopover({ folder, anchor, onClose }: FolderPopoverProps) {
  const [path, setPath] = useState<TreeNode[]>([folder]);
  const nodes = useTreeStore((state) => state.nodes);
  const current = path[path.length - 1];
  const children = childrenOf(nodes, current.id);

  function pick(node: TreeNode, event: MouseEvent) {
    if (node.kind === "folder") return setPath([...path, node]);
    onClose();
    openNode(node, event.metaKey || event.ctrlKey || event.altKey);
  }

  return (
    <MenuFrame at={anchor} onClose={onClose}>
      {path.length > 1 ? (
        <button className="pm-row" onClick={() => setPath(path.slice(0, -1))}>
          <span className="pm-row-icon">
            <HugeiconsIcon icon={ArrowLeft01Icon} size={16} strokeWidth={1.6} />
          </span>
          <span className="pm-row-label">{current.title || "Untitled"}</span>
        </button>
      ) : (
        <div className="pm-heading">{current.title || "Untitled"}</div>
      )}
      <div className="es-folder-list">
        {children.map((node) => (
          <ChildRow key={node.id} node={node} onPick={(event) => pick(node, event)} />
        ))}
        {children.length === 0 && <div className="es-folder-empty">Empty folder</div>}
      </div>
    </MenuFrame>
  );
}
