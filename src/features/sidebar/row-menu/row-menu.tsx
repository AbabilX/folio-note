import { useState } from "react";
import type { TreeNode } from "../../../lib/types";
import { useTreeStore } from "../../../stores/tree-store";
import { ConfirmDelete } from "./confirm-delete";
import { pickFiles } from "./pick-files";
import { MenuItem, PopupMenu, type MenuPoint } from "./popup-menu";

interface RowMenuProps {
  node: TreeNode;
  at: MenuPoint;
  onRename: () => void;
  onClose: () => void;
}

export function RowMenu({ node, at, onRename, onClose }: RowMenuProps) {
  const [confirming, setConfirming] = useState(false);
  const tree = useTreeStore.getState();
  const hasInside = useTreeStore((state) => state.nodes.some((item) => item.parent_id === node.id));
  const canHold = node.kind !== "file";

  function run(action: () => void) {
    onClose();
    action();
  }

  async function upload() {
    onClose();
    const files = await pickFiles();
    if (files.length > 0) tree.uploadFiles(node.id, files);
  }

  return (
    <PopupMenu at={at} onClose={onClose}>
      {confirming ? (
        <ConfirmDelete
          title={node.title}
          hasInside={hasInside}
          onCancel={() => setConfirming(false)}
          onConfirm={() => run(() => tree.remove(node.id))}
        />
      ) : (
        <>
          {canHold && <MenuItem label="New page" onPick={() => run(() => tree.create(node.id, "page", "Untitled"))} />}
          {canHold && <MenuItem label="New folder" onPick={() => run(() => tree.create(node.id, "folder", "New folder"))} />}
          {canHold && <MenuItem label="Upload files…" onPick={upload} />}
          {canHold && <div className="sb-menu-line" />}
          <MenuItem label="Rename" onPick={() => run(onRename)} />
          <MenuItem label="Delete…" danger onPick={() => setConfirming(true)} />
        </>
      )}
    </PopupMenu>
  );
}
