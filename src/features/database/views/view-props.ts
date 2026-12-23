import type { DatabaseRow, DatabaseViewInfo } from "../../../lib/types";
import type { Column } from "../model/field-ref";
import type { NewRowGroup } from "../model/new-row-values";
import type { ViewConfig } from "../model/view-config";

export interface DatabaseViewProps {
  databaseId: number;
  view: DatabaseViewInfo;
  config: ViewConfig;
  columns: Column[];
  rows: DatabaseRow[];
  today: string;
  locked: boolean;
  inline: boolean;
  createdRowId: number | null;
  onCreatedShown: () => void;
  onConfig: (config: ViewConfig) => void;
  onNewRow: (group?: NewRowGroup) => Promise<number | null>;
  onFilterBy: (column: Column) => void;
}
