import { useState } from "react";
import type { Space } from "../../../lib/types";
import { useSpacesStore } from "../../../stores/spaces-store";
import { openThemePicker } from "../../space-theme";
import { ConfirmDelete } from "../row-menu/confirm-delete";
import { MenuItem, PopupMenu, type MenuPoint } from "../row-menu/popup-menu";
import { SpaceForm } from "./space-form";

interface SpaceMenuProps {
  space: Space;
  at: MenuPoint;
  canDelete: boolean;
  onClose: () => void;
}

export function SpaceMenu({ space, at, canDelete, onClose }: SpaceMenuProps) {
  const [mode, setMode] = useState<"menu" | "rename" | "delete">("menu");
  const { update, remove } = useSpacesStore.getState();

  return (
    <PopupMenu at={at} preferred="above" onClose={onClose}>
      {mode === "menu" && (
        <>
          <MenuItem label="Rename space" onPick={() => setMode("rename")} />
          <MenuItem
            label="Edit theme…"
            onPick={() => {
              onClose();
              openThemePicker(space.id, at);
            }}
          />
          {canDelete && <MenuItem label="Delete space…" danger onPick={() => setMode("delete")} />}
        </>
      )}
      {mode === "rename" && (
        <SpaceForm
          initialName={space.name}
          initialIcon={space.icon}
          submitLabel="Save"
          onCancel={onClose}
          onSubmit={(name, icon) => {
            onClose();
            update(space.id, name, icon);
          }}
        />
      )}
      {mode === "delete" && (
        <ConfirmDelete
          title={space.name}
          hasInside
          onCancel={onClose}
          onConfirm={() => {
            onClose();
            remove(space.id);
          }}
        />
      )}
    </PopupMenu>
  );
}
