import { Add01Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { useState, type KeyboardEvent, type RefObject } from "react";
import type { DatabaseField } from "../../../lib/types";
import { useDragReorder } from "../drag-reorder/use-drag-reorder";
import { AddFieldPanel } from "../fields/add-field-panel";
import { setFieldShown } from "../model/column-visibility";
import { fieldRef, type Column, type FieldRef } from "../model/field-ref";
import { setSort } from "../model/sort-edits";
import { DatabasePopup } from "../popup";
import type { DatabaseViewProps } from "../views/view-props";
import { HeaderCell } from "./header-cell";
import type { HeaderChange } from "./header-menu";
import { moveColumn } from "./model/table-columns";
import { useColumnResize } from "./use-column-resize";

interface TableHeaderProps extends Pick<DatabaseViewProps, "databaseId" | "config" | "columns" | "locked" | "onConfig" | "onFilterBy"> {
  shown: Column[];
  gridRef: RefObject<HTMLElement | null>;
  onDown: (ref: FieldRef) => void;
}

const ADD_MENU = "add";

export function TableHeader({ databaseId, config, columns, shown, locked, gridRef, onConfig, onFilterBy, onDown }: TableHeaderProps) {
  const [openMenu, setOpenMenu] = useState<FieldRef | typeof ADD_MENU | null>(null);
  const move = (from: number, to: number) => onConfig(moveColumn(config, columns, from, to));
  const drag = useDragReorder({ axis: "x", disabled: locked, onMove: move });
  const resize = useColumnResize({ gridRef, columns: shown, widths: config.widths, onWidths: (widths) => onConfig({ ...config, widths }) });

  function change(action: HeaderChange, column: Column, index: number) {
    if (action === "filter") return onFilterBy(column);
    if (action === "move-left") return move(index, index - 1);
    if (action === "move-right") return move(index, index + 1);
    if (action === "hide") return onConfig(setFieldShown(config, columns, column.ref, false));
    onConfig({ ...config, sorts: setSort(config.sorts, column.ref, action === "sort-asc" ? "asc" : "desc") });
  }

  function showAdded(field: DatabaseField | null) {
    setOpenMenu(null);
    if (field) requestAnimationFrame(() => focusHeader(gridRef.current, fieldRef(field.id)));
  }

  function moveBetweenHeaders(event: KeyboardEvent, index: number) {
    const steps: Record<string, number> = { ArrowLeft: -1, ArrowRight: 1 };
    const next = shown[index + (steps[event.key] ?? 0)];
    if (event.key === "ArrowDown") onDown(shown[index].ref);
    else if (event.key in steps && next) focusHeader(gridRef.current, next.ref);
    else return;
    event.preventDefault();
  }

  return (
    <div className="db-row db-head" role="row" aria-rowindex={1}>
      {shown.map((column, index) => (
        <HeaderCell
          key={column.ref}
          databaseId={databaseId}
          column={column}
          index={index}
          count={shown.length}
          locked={locked}
          sort={config.sorts.find((sort) => sort.field === column.ref)?.direction}
          menuOpen={openMenu === column.ref}
          dragHandle={index === 0 ? {} : drag.handleProps(index)}
          dropTarget={drag.targetProps(index, shown.length)}
          onMenu={(open) => setOpenMenu(open ? column.ref : null)}
          onChange={(action) => change(action, column, index)}
          onKeyDown={(event) => moveBetweenHeaders(event, index)}
          onResize={(event) => resize.start(event, column)}
          onFit={() => resize.fit(column)}
        />
      ))}
      <div className="db-cell db-head-add" role="presentation">
        {!locked && (
          <button type="button" className="db-icon-button" aria-label="Add property" title="Add property" onClick={() => setOpenMenu(openMenu === ADD_MENU ? null : ADD_MENU)}>
            <HugeiconsIcon icon={Add01Icon} size={16} strokeWidth={1.7} />
          </button>
        )}
        {openMenu === ADD_MENU && (
          <DatabasePopup label="New property" width={230} onClose={() => setOpenMenu(null)}>
            <AddFieldPanel databaseId={databaseId} columns={columns} onAdded={showAdded} />
          </DatabasePopup>
        )}
      </div>
    </div>
  );
}

export function focusHeader(grid: HTMLElement | null, ref: FieldRef) {
  grid?.querySelector<HTMLElement>(`[data-ref="${ref}"] .db-head-button`)?.focus();
}
