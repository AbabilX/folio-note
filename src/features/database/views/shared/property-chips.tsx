import type { DatabaseRow } from "../../../../lib/types";
import { CellContent } from "../../cells/cell-content";
import type { Column } from "../../model/field-ref";
import type { ViewConfig } from "../../model/view-config";
import { cardColumns } from "./card-columns";

interface PropertyChipsProps {
  row: DatabaseRow;
  columns: Column[];
  config: ViewConfig;
}

export function PropertyChips({ row, columns, config }: PropertyChipsProps) {
  const shown = cardColumns(columns, config, row);
  if (shown.length === 0) return null;
  return (
    <span className="db-props">
      {shown.map((column) => (
        <span key={column.ref} className="db-prop" data-kind={column.kind} title={column.label}>
          <CellContent row={row} column={column} />
          {column.kind === "checkbox" && <span className="db-text">{column.label}</span>}
        </span>
      ))}
    </span>
  );
}
