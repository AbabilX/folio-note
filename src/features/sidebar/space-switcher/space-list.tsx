import type { KeyboardEvent } from "react";
import { neighbourIndex } from "../../../lib/space-order/space-order";
import { runShortcutAction } from "../../../lib/shortcuts/runners";
import { useShortcutLabel } from "../../../lib/shortcuts/use-shortcut-label";
import type { Space } from "../../../lib/types";
import { useSpacesStore } from "../../../stores/spaces-store";
import { MenuItem } from "../row-menu/popup-menu";
import type { SpaceReorder } from "./use-space-reorder";
import "./space-reorder.css";

interface SpaceListProps {
  spaces: Space[];
  activeSpaceId: number | null;
  reorder: SpaceReorder;
  onPick: (id: number) => void;
  onNew: () => void;
  onClose: () => void;
}

// Alt + arrow up/down moves the focused space one step, for people who cannot drag.
function moveWithKeyboard(event: KeyboardEvent, spaces: Space[], id: number) {
  if (!event.altKey || (event.key !== "ArrowUp" && event.key !== "ArrowDown")) return;
  event.preventDefault();
  const index = neighbourIndex(spaces, id, event.key === "ArrowUp" ? -1 : 1);
  if (index !== null) void useSpacesStore.getState().move(id, index);
}

export function SpaceList({ spaces, activeSpaceId, reorder, onPick, onNew, onClose }: SpaceListProps) {
  const keys = useShortcutLabel("switch-space");
  return (
    <>
      <MenuItem label={keys ? `Switch space… (${keys})` : "Switch space…"} onPick={() => {
        onClose();
        runShortcutAction("switch-space");
      }} />
      {spaces.map((space) => (
        <div
          key={space.id}
          className={`sb-space-row${reorder.dragClassFor(space)}`}
          onKeyDown={(event) => moveWithKeyboard(event, spaces, space.id)}
          {...reorder.dragPropsFor(space)}
        >
          <MenuItem
            label={`${space.icon ? `${space.icon} ` : ""}${space.name}${space.id === activeSpaceId ? " ✓" : ""}`}
            onPick={() => onPick(space.id)}
          />
        </div>
      ))}
      <MenuItem label="+ New space…" onPick={onNew} />
    </>
  );
}
