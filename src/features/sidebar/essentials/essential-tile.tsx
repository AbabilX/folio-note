import { PinOffIcon } from "@hugeicons/core-free-icons";
import { useState, type DragEvent, type MouseEvent } from "react";
import type { TreeNode } from "../../../lib/types";
import { useTreeStore } from "../../../stores/tree-store";
import { MenuRow, type MenuPoint } from "../../page-menu";
import { MenuFrame } from "../../page-menu/menu/menu-frame";
import { NodeIcon } from "../icons";
import { rowIcon } from "../tree-row/row-icon";
import { carriesTile, finishTileDrag, startTileDrag } from "./drag/tile-drag";
import { useEssentialsStore } from "./essentials-store";
import { openEssential } from "./open-essential";

interface EssentialTileProps {
  node: TreeNode;
  index: number;
}

function wantsBeside(event: MouseEvent): boolean {
  return event.metaKey || event.ctrlKey || event.altKey;
}

export function EssentialTile({ node, index }: EssentialTileProps) {
  const [menuAt, setMenuAt] = useState<MenuPoint | null>(null);
  const [dropHere, setDropHere] = useState(false);
  const selected = useTreeStore((state) => state.selectedId === node.id);
  const dragging = useEssentialsStore((state) => state.draggingTileId === node.id);

  function onDragOver(event: DragEvent) {
    if (!carriesTile(event)) return;
    event.preventDefault();
    event.stopPropagation();
    setDropHere(true);
  }

  function onDrop(event: DragEvent) {
    if (!carriesTile(event)) return;
    event.preventDefault();
    event.stopPropagation();
    setDropHere(false);
    const essentials = useEssentialsStore.getState();
    if (essentials.draggingTileId !== null) essentials.move(essentials.draggingTileId, index);
  }

  const classes = ["es-tile", selected && "es-tile-selected", dragging && "es-tile-dragging", dropHere && "es-tile-drop"];

  return (
    <button
      className={classes.filter(Boolean).join(" ")}
      title={node.title || "Untitled"}
      aria-label={node.title || "Untitled"}
      draggable
      onClick={(event) => openEssential(node, wantsBeside(event))}
      onContextMenu={(event) => {
        event.preventDefault();
        setMenuAt({ x: event.clientX, y: event.clientY });
      }}
      onDragStart={(event) => startTileDrag(event, node.id)}
      onDragEnd={() => finishTileDrag(node.id)}
      onDragOver={onDragOver}
      onDragLeave={() => setDropHere(false)}
      onDrop={onDrop}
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
    </button>
  );
}
