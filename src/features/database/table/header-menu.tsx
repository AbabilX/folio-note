import { ArrowDown02Icon, ArrowLeft02Icon, ArrowRight02Icon, ArrowUp02Icon, Delete02Icon, FilterHorizontalIcon, PaintBoardIcon, ViewOffSlashIcon } from "@hugeicons/core-free-icons";
import type { IconSvgElement } from "@hugeicons/react";
import { useState } from "react";
import { OptionsPanel } from "../fields/options-panel";
import type { Column } from "../model/field-ref";
import { NAME_LIMIT } from "../model/view-kinds";
import { DatabasePopup } from "../popup";
import { ConfirmPanel } from "../popup/confirm-panel";
import { MenuButton } from "../popup/menu-button";
import { NameInput } from "../popup/name-input";
import { useDatabaseStore } from "../store";
import { headerActions, type HeaderActionId } from "./model/header-actions";

const ICONS: Record<HeaderActionId, IconSvgElement> = {
  options: PaintBoardIcon,
  "sort-asc": ArrowUp02Icon,
  "sort-desc": ArrowDown02Icon,
  filter: FilterHorizontalIcon,
  "move-left": ArrowLeft02Icon,
  "move-right": ArrowRight02Icon,
  hide: ViewOffSlashIcon,
  delete: Delete02Icon,
};

export type HeaderChange = Exclude<HeaderActionId, "options" | "delete">;

interface HeaderMenuProps {
  databaseId: number;
  column: Column;
  index: number;
  count: number;
  onChange: (change: HeaderChange) => void;
  onClose: () => void;
}

export function HeaderMenu({ databaseId, column, index, count, onChange, onClose }: HeaderMenuProps) {
  const [page, setPage] = useState<"menu" | "options" | "delete">("menu");
  const { fieldId, label, options } = column;

  function pick(action: HeaderActionId) {
    if (action === "options" || action === "delete") return setPage(action);
    onClose();
    onChange(action);
  }

  function remove() {
    onClose();
    if (fieldId !== null) void useDatabaseStore.getState().deleteField(databaseId, fieldId);
  }

  return (
    <DatabasePopup page={page} label={`${label} property`} onClose={onClose}>
      {page === "options" && <OptionsPanel databaseId={databaseId} column={column} />}
      {page === "delete" && (
        <ConfirmPanel
          question={`Delete “${label}”?`}
          detail="Its values are removed from every row. This cannot be undone."
          confirm="Delete"
          onCancel={() => setPage("menu")}
          onConfirm={remove}
        />
      )}
      {page === "menu" && (
        <>
          {fieldId !== null && (
            <div className="db-popup-pad">
              <NameInput
                label="Property name"
                name={label}
                limit={NAME_LIMIT}
                onSave={(name) => void useDatabaseStore.getState().updateField(databaseId, fieldId, name, options)}
                onDone={onClose}
              />
            </div>
          )}
          {headerActions(column, { index, count, locked: false }).map(({ id, label: words }) => (
            <MenuButton key={id} icon={ICONS[id]} label={words} danger={id === "delete"} onPick={() => pick(id)} />
          ))}
        </>
      )}
    </DatabasePopup>
  );
}
