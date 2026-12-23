import type { DatabaseRow, FieldOption } from "../../../../lib/types";
import type { Column } from "../../model/field-ref";

export type EditStep = "stay" | "down" | "right" | "left" | "leave";

export interface CellEditorProps {
  row: DatabaseRow;
  column: Column;
  draft: string | null;
  today: string;
  onSave: (value: string | null) => void;
  onDone: (step: EditStep) => void;
  onSaveOptions?: (options: FieldOption[]) => void;
}

export function stepForTab(backwards: boolean): EditStep {
  return backwards ? "left" : "right";
}
