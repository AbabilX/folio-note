import { cellText } from "../../model/cell-text";
import { toPlainNumber } from "../../model/number-text";
import type { CellEditorProps } from "./editor-props";
import { InlineInput } from "./inline-input";

export function NumberEditor({ row, column, draft, onSave, onDone }: CellEditorProps) {
  return (
    <InlineInput
      label={column.label}
      initial={cellText(row, column)}
      draft={draft}
      numeric
      parse={toPlainNumber}
      refusal="Enter a number, for example 12.5"
      onSave={onSave}
      onDone={onDone}
    />
  );
}
