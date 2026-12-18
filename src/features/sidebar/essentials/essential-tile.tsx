import { PinOffIcon } from "@hugeicons/core-free-icons";
import { useState, type KeyboardEvent, type MouseEvent } from "react";
import type { PopupAnchor } from "../../../lib/popup-position/place-popup";
import type { TreeNode } from "../../../lib/types";
import { useTreeStore } from "../../../stores/tree-store";
import { MenuRow, type MenuPoint } from "../../page-menu";
import { MenuFrame } from "../../page-menu/menu/menu-frame";
import { NodeIcon } from "../icons";
import { rowIcon } from "../tree-row/row-icon";
import { nextKeyboardIndex } from "./drag/sort-math";
import { pressTile, takeSkippedClick } from "./drag/tile-sort";
import { useEssentialsStore } from "./essentials-store";
import { FolderPopover } from "./folder-popover";
import { openEssential, prepareFolder } from "./open-essential";

interface EssentialTileProps {
  node: TreeNode;
  index: number;
  count: number;
}

function wantsBeside(event: MouseEvent): boolean {
  return event.metaKey || event.ctrlKey || event.altKey;
}

function keyboardStep(event: KeyboardEvent): number {
  if (!event.altKey) return 0;
  if (event.key === "ArrowLeft") return -1;
  if (event.key === "ArrowRight") return 1;
  return 0;
}

export function EssentialTile({ node, index, count }: EssentialTileProps) {
  const [menuAt, setMenuAt] = useState<MenuPoint | null>(null);
  const [folderAt, setFolderAt] = useState<PopupAnchor | null>(null);
  const selected = useTreeStore((state) => state.selectedId === node.id);

  async function onClick(event: MouseEvent<HTMLButtonElement>) {
    if (takeSkippedClick()) return;
    if (node.kind !== "folder") return openEssential(node, wantsBeside(event));
    const box = event.currentTarget.getBoundingClientRect();
    if (await prepareFolder(node)) setFolderAt({ x: box.left, y: box.top, width: box.width, height: box.height });
  }

  function onKeyDown(event: KeyboardEvent) {
    const step = keyboardStep(event);
    if (step === 0) return;
    event.preventDefault();
    const target = nextKeyboardIndex(index, step, count);
    if (target !== index) useEssentialsStore.getState().move(node.id, target);
  }

  return (
    <button
      className={selected ? "es-tile es-tile-selected" : "es-tile"}
      title={node.title || "Untitled"}
      aria-label={node.title || "Untitled"}
      onPointerDown={(event) => pressTile(event, node.id, index)}
      onClick={onClick}
      onKeyDown={onKeyDown}
      onContextMenu={(event) => {
        event.preventDefault();
        setMenuAt({ x: event.clientX, y: event.clientY });
      }}
    >
      <NodeIcon icon={rowIcon(node, false)} size={20} emojiClassName="es-tile-emoji" />
      {menuAt && (
        <MenuFrame at={menuAt} onClose={() => setMenuAt(null)}>
          <MenuRow
            icon={PinOffIcon}
            label="Remove from Essentials"
            onPick={() => {
              setMenuAt(null);
              useEssentialsStore.getState().unpin(node.id);
            }}
          />
        </MenuFrame>
      )}
      {folderAt && <FolderPopover folder={node} anchor={folderAt} onClose={() => setFolderAt(null)} />}
    </button>
  );
}
