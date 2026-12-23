import { Copy01Icon, Delete02Icon, Link01Icon, PencilEdit01Icon, SidebarRightIcon } from "@hugeicons/core-free-icons";
import type { IconSvgElement } from "@hugeicons/react";
import type { PopupAnchor } from "../../../lib/popup-position/place-popup";
import type { DatabaseRow } from "../../../lib/types";
import { DatabasePopup } from "../popup";
import { MenuButton } from "../popup/menu-button";
import { runRowAction, type RowActionId } from "./row-actions";

const ITEMS: { id: RowActionId; label: string; icon: IconSvgElement }[] = [
  { id: "open", label: "Open", icon: PencilEdit01Icon },
  { id: "open-beside", label: "Open beside", icon: SidebarRightIcon },
  { id: "duplicate", label: "Duplicate", icon: Copy01Icon },
  { id: "copy-link", label: "Copy link", icon: Link01Icon },
  { id: "trash", label: "Move to Trash", icon: Delete02Icon },
];

interface RowMenuProps {
  databaseId: number;
  row: DatabaseRow;
  at?: PopupAnchor;
  onClose: () => void;
}

export function RowMenu({ databaseId, row, at, onClose }: RowMenuProps) {
  function pick(action: RowActionId) {
    onClose();
    runRowAction(action, databaseId, row);
  }

  return (
    <DatabasePopup label="Row menu" width={210} at={at} onClose={onClose}>
      {ITEMS.map(({ id, label, icon }) => (
        <MenuButton key={id} icon={icon} label={label} danger={id === "trash"} onPick={() => pick(id)} />
      ))}
    </DatabasePopup>
  );
}
