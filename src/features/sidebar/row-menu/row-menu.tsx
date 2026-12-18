import { Add01Icon, FolderAddIcon, Upload04Icon } from "@hugeicons/core-free-icons";
import type { TreeNode } from "../../../lib/types";
import { useTreeStore } from "../../../stores/tree-store";
import { MenuLine, MenuRow, PageMenu, type MenuPoint } from "../../page-menu";
import { fitsUnder } from "../tree/depth-limit";
import { pickFiles } from "./pick-files";

interface RowMenuProps {
  node: TreeNode;
  at: MenuPoint;
  onRename: () => void;
  onClose: () => void;
}

function NewInside({ node, onClose }: { node: TreeNode; onClose: () => void }) {
  const tree = useTreeStore.getState();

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
    <>
      <MenuRow icon={Add01Icon} label="New page inside" onPick={() => run(() => tree.create(node.id, "page", "Untitled"))} />
      <MenuRow icon={FolderAddIcon} label="New folder inside" onPick={() => run(() => tree.create(node.id, "folder", "New folder"))} />
      <MenuRow icon={Upload04Icon} label="Upload files…" onPick={upload} />
      <MenuLine />
    </>
  );
}

export function RowMenu({ node, at, onRename, onClose }: RowMenuProps) {
  const roomInside = useTreeStore((state) => node.kind !== "file" && fitsUnder(state.nodes, node.id, null));
  const extra = roomInside ? <NewInside node={node} onClose={onClose} /> : null;
  return <PageMenu node={node} at={at} onClose={onClose} onRename={onRename} extra={extra} />;
}
