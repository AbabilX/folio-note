import type { DatabaseRow } from "../../../lib/types";
import { cellText } from "./cell-text";
import type { Column } from "./field-ref";
import { textKey } from "./text-key";

export function searchRows(rows: DatabaseRow[], columns: Column[], query: string): DatabaseRow[] {
  const wanted = textKey(query.trim());
  if (!wanted) return rows;
  return rows.filter((row) => columns.some((column) => textKey(cellText(row, column)).includes(wanted)));
}
