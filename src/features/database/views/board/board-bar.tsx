import type { Column, FieldRef } from "../../model/field-ref";
import type { BoardColumnData } from "./model/board-columns";

const GROUPABLE = ["status", "select", "multi_select", "checkbox"];

interface BoardBarProps {
  columns: Column[];
  groupRef: FieldRef;
  hidden: BoardColumnData[];
  sorted: boolean;
  locked: boolean;
  onGroup: (ref: FieldRef) => void;
  onShow: (id: string) => void;
}

export function BoardBar({ columns, groupRef, hidden, sorted, locked, onGroup, onShow }: BoardBarProps) {
  return (
    <div className="db-view-bar">
      <label className="db-view-pick">
        Group by
        <select className="db-select" value={groupRef} disabled={locked} onChange={(event) => onGroup(event.target.value as FieldRef)}>
          {columns.filter((column) => GROUPABLE.includes(column.kind)).map((column) => (
            <option key={column.ref} value={column.ref}>
              {column.label}
            </option>
          ))}
        </select>
      </label>
      {hidden.map((group) => (
        <button key={group.id} type="button" className="db-button db-board-hidden" disabled={locked} onClick={() => onShow(group.id)}>
          Show {group.label} ({group.rows.length})
        </button>
      ))}
      {sorted && <span className="db-view-hint">Sorted: cards keep the sort order</span>}
    </div>
  );
}
