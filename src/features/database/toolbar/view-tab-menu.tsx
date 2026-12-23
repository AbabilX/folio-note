import { ArrowLeft02Icon, ArrowRight02Icon, Copy01Icon, Delete02Icon, Tick02Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { useState } from "react";
import type { DatabaseViewInfo } from "../../../lib/types";
import { NAME_LIMIT, VIEW_KINDS } from "../model/view-kinds";
import { DatabasePopup } from "../popup";
import { ConfirmPanel } from "../popup/confirm-panel";
import { MenuButton } from "../popup/menu-button";
import { NameInput } from "../popup/name-input";
import { useDatabaseStore } from "../store";
import { changeViewKind, deleteView, duplicateView, type ViewContext } from "./view-commands";
import { VIEW_ICONS } from "./view-kind-icon";

interface ViewTabMenuProps {
  view: DatabaseViewInfo;
  context: ViewContext;
  onClose: () => void;
}

export function ViewTabMenu({ view, context, onClose }: ViewTabMenuProps) {
  const [confirming, setConfirming] = useState(false);
  const { databaseId, views } = context;
  const place = views.indexOf(view);
  const store = useDatabaseStore.getState();

  function run(command: () => Promise<void>) {
    onClose();
    void command();
  }

  if (confirming) {
    return (
      <DatabasePopup label="Delete view" page="delete" onClose={onClose}>
        <ConfirmPanel
          question={`Delete “${view.name}”?`}
          detail="Only this view goes away. The rows stay."
          confirm="Delete"
          onCancel={() => setConfirming(false)}
          onConfirm={() => run(() => deleteView(view, context))}
        />
      </DatabasePopup>
    );
  }

  return (
    <DatabasePopup label={`${view.name} view`} page="menu" width={230} onClose={onClose}>
      <div className="db-popup-pad">
        <NameInput label="View name" name={view.name} limit={NAME_LIMIT} autoFocus onSave={(name) => void store.renameView(databaseId, view.id, name)} onDone={onClose} />
      </div>
      <MenuButton icon={Copy01Icon} label="Duplicate" onPick={() => run(() => duplicateView(view, context))} />
      {place > 0 && <MenuButton icon={ArrowLeft02Icon} label="Move left" onPick={() => run(() => store.moveView(databaseId, view.id, place - 1))} />}
      {place < views.length - 1 && <MenuButton icon={ArrowRight02Icon} label="Move right" onPick={() => run(() => store.moveView(databaseId, view.id, place + 1))} />}
      {views.length > 1 && <MenuButton icon={Delete02Icon} label="Delete view" danger onPick={() => setConfirming(true)} />}
      <div className="db-popup-line" />
      <div className="pm-heading">Show as</div>
      {VIEW_KINDS.map(({ kind, label }) => (
        <MenuButton
          key={kind}
          icon={VIEW_ICONS[kind]}
          label={label}
          after={kind === view.kind && <HugeiconsIcon className="pm-row-mark" icon={Tick02Icon} size={14} strokeWidth={2} />}
          onPick={() => run(() => changeViewKind(view, kind, context))}
        />
      ))}
    </DatabasePopup>
  );
}
