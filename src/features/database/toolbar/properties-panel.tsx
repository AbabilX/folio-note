import { Add01Icon, DragDropVerticalIcon, TextWrapIcon, ViewIcon, ViewOffSlashIcon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { useState } from "react";
import type { ViewKind } from "../../../lib/types";
import { useDragReorder } from "../drag-reorder/use-drag-reorder";
import { AddFieldPanel } from "../fields/add-field-panel";
import { ColumnIcon } from "../fields/column-icon";
import { orderedColumns, setFieldShown } from "../model/column-visibility";
import { fieldRef, type Column } from "../model/field-ref";
import { reorderFields, titleFirst } from "../model/reorder-fields";
import type { ViewConfig } from "../model/view-config";
import { DatabasePopup } from "../popup";
import { MenuButton } from "../popup/menu-button";
import "../fields/fields.css";

interface PropertiesPanelProps {
  databaseId: number;
  viewKind: ViewKind;
  config: ViewConfig;
  columns: Column[];
  onConfig: (config: ViewConfig) => void;
  onClose: () => void;
}

export function PropertiesPanel({ databaseId, viewKind, config, columns, onConfig, onClose }: PropertiesPanelProps) {
  const [adding, setAdding] = useState(false);
  const all = titleFirst(orderedColumns(columns, config));
  const drag = useDragReorder({ axis: "y", onMove: (from, to) => onConfig(reorderFields(config, columns, from, to)) });

  if (adding) {
    return (
      <DatabasePopup label="New property" page="add" width={280} onClose={onClose}>
        <AddFieldPanel databaseId={databaseId} columns={columns} onAdded={(field) => (field ? showNew(field.id) : setAdding(false))} />
      </DatabasePopup>
    );
  }

  function showNew(fieldId: number) {
    const ref = fieldRef(fieldId);
    if (viewKind !== "table") onConfig({ ...config, order: [...all.map((column) => column.ref), ref] });
    setAdding(false);
  }

  return (
    <DatabasePopup label="Properties" page="list" width={280} onClose={onClose}>
      <div className="pm-heading">Shown in this view</div>
      {all.map((column, index) => {
        const { ref, label, icon } = column;
        const isShown = !config.hidden.includes(ref);
        const isTitle = ref === "title";
        return (
          <div key={ref} className="db-property" {...drag.targetProps(index, all.length)}>
            <span className="db-drag-handle" title={isTitle ? undefined : "Drag to move"} {...(isTitle ? { style: { visibility: "hidden" } } : drag.handleProps(index))}>
              <HugeiconsIcon icon={DragDropVerticalIcon} size={14} strokeWidth={1.8} />
            </span>
            <button
              type="button"
              className={`pm-row${isShown ? "" : " db-property-hidden"}`}
              aria-pressed={isShown}
              aria-label={`Show ${label}`}
              disabled={isTitle}
              onClick={() => onConfig(setFieldShown(config, columns, ref, !isShown))}
            >
              <ColumnIcon name={icon} />
              <span className="pm-row-label">{label}</span>
              <HugeiconsIcon className="pm-row-mark" icon={isShown ? ViewIcon : ViewOffSlashIcon} size={15} strokeWidth={1.7} />
            </button>
          </div>
        );
      })}
      <div className="db-popup-line" />
      <MenuButton icon={Add01Icon} label="New property" onPick={() => setAdding(true)} />
      {viewKind === "table" && (
        <MenuButton
          icon={TextWrapIcon}
          label="Wrap long text"
          after={<span className="pm-row-shortcut">{config.wrap ? "On" : "Off"}</span>}
          onPick={() => onConfig({ ...config, wrap: !config.wrap })}
        />
      )}
    </DatabasePopup>
  );
}
