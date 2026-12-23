import { MoreHorizontalIcon, SidebarRightIcon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { memo, type ReactNode } from "react";
import type { DatabaseRow } from "../../../lib/types";
import { CellContent } from "../cells/cell-content";
import { shownTitle } from "../../editor/page-title/blank-title";
import type { Column, FieldRef } from "../model/field-ref";
import { cellId } from "./cell-dom";

interface TableRowProps {
  row: DatabaseRow;
  index: number;
  columns: Column[];
  gridId: string;
  activeRef: FieldRef | null;
  selectedFrom: number;
  selectedTo: number;
  menuOpen: boolean;
  editor: ReactNode;
}

function RowTools({ title }: { title: string }) {
  return (
    <span className="db-row-tools">
      <button type="button" className="db-open" tabIndex={-1} data-action="open" aria-label={`Open ${title} beside`} title="Open beside">
        <HugeiconsIcon icon={SidebarRightIcon} size={13} strokeWidth={1.8} />
        <span className="db-open-label">Open</span>
      </button>
      <button type="button" className="db-icon-button" tabIndex={-1} data-action="menu" aria-label={`Menu of ${title}`} title="More">
        <HugeiconsIcon icon={MoreHorizontalIcon} size={15} strokeWidth={2} />
      </button>
    </span>
  );
}

export const TableRow = memo(function TableRow({ row, index, columns, gridId, activeRef, selectedFrom, selectedTo, menuOpen, editor }: TableRowProps) {
  return (
    <div className={`db-row db-body-row${menuOpen ? " db-row-menu-open" : ""}`} role="row" aria-rowindex={index + 2} data-row={row.node.id}>
      {columns.map((column, place) => {
        const { ref, kind } = column;
        const isActive = ref === activeRef;
        const isSelected = place >= selectedFrom && place <= selectedTo;
        const isEditing = isActive && editor !== null;
        const classes = ["db-cell", `db-cell-${kind}`, isActive && "db-cell-active", isSelected && !isActive && "db-cell-selected", isEditing && "db-cell-editing"];
        return (
          <div
            key={ref}
            id={cellId(gridId, row.node.id, ref)}
            className={classes.filter(Boolean).join(" ")}
            role="gridcell"
            aria-colindex={place + 1}
            aria-selected={isSelected}
            aria-readonly={row.node.locked || kind === "edited" || undefined}
            data-ref={ref}
          >
            <CellContent row={row} column={column} />
            {kind === "title" && <RowTools title={shownTitle(row.node.title) || "Untitled"} />}
            {isEditing && editor}
          </div>
        );
      })}
      <div className="db-cell" role="presentation" />
    </div>
  );
});
