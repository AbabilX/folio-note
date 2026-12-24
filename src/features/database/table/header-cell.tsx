import { ArrowDown02Icon, ArrowUp02Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import type { HTMLAttributes, KeyboardEvent, PointerEvent } from "react";
import { ColumnIcon } from "../fields/column-icon";
import type { Column } from "../model/field-ref";
import type { Sort } from "../model/view-config";
import { HeaderMenu, type HeaderChange } from "./header-menu";

const ARIA_SORT = { asc: "ascending", desc: "descending" } as const;

interface HeaderCellProps {
  databaseId: number;
  column: Column;
  index: number;
  count: number;
  locked: boolean;
  sort?: Sort["direction"];
  menuOpen: boolean;
  dragHandle: HTMLAttributes<HTMLElement>;
  dropTarget: HTMLAttributes<HTMLElement>;
  onMenu: (open: boolean) => void;
  onChange: (change: HeaderChange) => void;
  onKeyDown: (event: KeyboardEvent) => void;
  onResize: (event: PointerEvent<HTMLElement>) => void;
  onFit: () => void;
}

export function HeaderCell({ databaseId, column, index, count, locked, sort, menuOpen, dragHandle, dropTarget, onMenu, onChange, onKeyDown, onResize, onFit }: HeaderCellProps) {
  return (
    <div className="db-cell db-head-cell" role="columnheader" aria-colindex={index + 1} aria-sort={sort && ARIA_SORT[sort]} data-ref={column.ref} {...dropTarget}>
      <button
        type="button"
        className="db-head-button"
        title={column.label}
        aria-haspopup={locked ? undefined : "dialog"}
        aria-expanded={locked ? undefined : menuOpen}
        disabled={locked}
        onClick={() => onMenu(!menuOpen)}
        onKeyDown={onKeyDown}
        {...dragHandle}
      >
        <ColumnIcon name={column.icon} />
        <span className="db-text">{column.label}</span>
        {sort && <HugeiconsIcon className="db-head-sort" icon={sort === "asc" ? ArrowUp02Icon : ArrowDown02Icon} size={13} strokeWidth={1.8} aria-hidden="true" />}
      </button>
      {!locked && <span className="db-resize" role="separator" aria-orientation="vertical" aria-label={`Resize ${column.label}`} title="Drag to resize, double click to fit" onPointerDown={onResize} onMouseDown={(event) => event.preventDefault()} onDoubleClick={onFit} />}
      {menuOpen && <HeaderMenu databaseId={databaseId} column={column} index={index} count={count} onChange={onChange} onClose={() => onMenu(false)} />}
    </div>
  );
}
