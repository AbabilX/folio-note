import { Add01Icon, FolderAddIcon, SmileIcon, LayoutTable01Icon, Upload04Icon } from "@hugeicons/core-free-icons";
import type { TreeNode } from "../../../lib/types";
import { useTreeStore } from "../../../stores/tree-store";
import { useIsDatabase } from "../../database/store/use-is-database";
import { createDatabase } from "../../new-item/create-database";
import { MenuLine, MenuRow, PageMenu, type MenuPoint } from "../../page-menu";
import { fitsUnder } from "../tree/depth-limit";
import { EssentialsMenuRow } from "../essentials/essentials-menu-row";
import { pickFiles } from "./pick-files";

interface RowMenuProps {
  node: TreeNode;
  at: MenuPoint;
  onRename: () => void;
  onChangeIcon: () => void;
  onClose: () => void;
}

function NewInside({ node, onClose }: { node: TreeNode; onClose: () => void }) {
  const tree = useTreeStore.getState();
  const isDatabase = useIsDatabase(node.id);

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
      <MenuRow icon={Add01Icon} label={isDatabase ? "New row" : "New page inside"} onPick={() => run(() => tree.create(node.id, "page", "Untitled"))} />
      {!isDatabase && <MenuRow icon={LayoutTable01Icon} label="New database inside" onPick={() => run(() => createDatabase(node.id))} />}
      <MenuRow icon={FolderAddIcon} label="New folder inside" onPick={() => run(() => tree.create(node.id, "folder", "New folder"))} />
      <MenuRow icon={Upload04Icon} label="Upload files…" onPick={upload} />
      <MenuLine />
    </>
  );
}

function ChangeIcon({ onChangeIcon, onClose }: { onChangeIcon: () => void; onClose: () => void }) {
  function pick() {
    onClose();
    onChangeIcon();
  }
  return <MenuRow icon={SmileIcon} label="Change icon" onPick={pick} />;
}

export function RowMenu({ node, at, onRename, onChangeIcon, onClose }: RowMenuProps) {
  const roomInside = useTreeStore((state) => node.kind !== "file" && fitsUnder(state.nodes, node.id, null));
  const canChangeIcon = node.kind !== "file" && !node.locked;
  const extra = (
    <>
      <EssentialsMenuRow node={node} onClose={onClose} />
      {canChangeIcon && <ChangeIcon onChangeIcon={onChangeIcon} onClose={onClose} />}
      {roomInside ? <NewInside node={node} onClose={onClose} /> : canChangeIcon && <MenuLine />}
    </>
  );
  return <PageMenu node={node} at={at} onClose={onClose} onRename={onRename} extra={extra} />;
}
