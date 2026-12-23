import type { DatabaseRow } from "../../../../lib/types";
import { shownColumns } from "../../model/column-visibility";
import type { Column } from "../../model/field-ref";
import { isEmptyValue, readValue } from "../../model/read-value";
import type { ViewConfig } from "../../model/view-config";

export function cardColumns(columns: Column[], config: ViewConfig, row: DatabaseRow): Column[] {
  return shownColumns(columns, config).filter((column) => column.ref !== "title" && !isEmptyValue(readValue(row, column)));
}
