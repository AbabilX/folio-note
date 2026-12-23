import { useState } from "react";
import type { Space } from "../../../lib/types";
import { neighbourIndex } from "../../../lib/space-order/space-order";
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
  const [mode, setMode] = useState<"menu" | "rename" | "create" | "delete">("menu");
  const { create, update, remove, move } = useSpacesStore.getState();
  const spaces = useSpacesStore((state) => state.spaces);
  const earlierIndex = neighbourIndex(spaces, space.id, -1);
  const laterIndex = neighbourIndex(spaces, space.id, 1);

  return (
    <PopupMenu at={at} preferred="above" onClose={onClose}>
      {mode === "menu" && (
        <>
          <MenuItem label="New space…" onPick={() => setMode("create")} />
          <MenuItem label="Rename space" onPick={() => setMode("rename")} />
          <MenuItem
            label="Edit theme…"
            onPick={() => {
              onClose();
              openThemePicker(space.id, at);
            }}
          />
          {earlierIndex !== null && (
            <MenuItem
              label="Move earlier"
              onPick={() => {
                onClose();
                void move(space.id, earlierIndex);
              }}
            />
          )}
          {laterIndex !== null && (
            <MenuItem
              label="Move later"
              onPick={() => {
                onClose();
                void move(space.id, laterIndex);
              }}
            />
          )}
          {canDelete && <MenuItem label="Delete space…" danger onPick={() => setMode("delete")} />}
        </>
      )}
      {mode === "create" && (
        <SpaceForm
          submitLabel="Create"
          onCancel={onClose}
          onSubmit={(name, icon) => {
            onClose();
            void create(name, icon);
          }}
        />
      )}
      {mode === "rename" && (
        <SpaceForm
          initialName={space.name}
          initialIcon={space.icon}
          submitLabel="Save"
          onCancel={onClose}
          onSubmit={(name, icon) => {
            onClose();
            void update(space.id, name, icon);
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
            void remove(space.id);
          }}
        />
      )}
    </PopupMenu>
  );
}
