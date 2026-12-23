import { STATUS_OPTIONS } from "../../../editor/page-properties/status-options";
import { StatusChip } from "../option-chip";
import { ChoicePicker } from "./choice-picker";
import type { CellEditorProps } from "./editor-props";

const CHOICES = STATUS_OPTIONS.map(({ value, label }) => ({ key: value, label, chip: <StatusChip status={value} /> }));

export function StatusEditor({ row, column, draft, onSave, onDone }: CellEditorProps) {
  return (
    <ChoicePicker
      label={column.label}
      choices={CHOICES}
      chosen={row.status ? [row.status] : []}
      draft={draft}
      onToggle={(status) => onSave(status === row.status ? null : status)}
      onDone={onDone}
    />
  );
}
