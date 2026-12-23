import { cleanText } from "../../model/clean-text";
import { cellText } from "../../model/cell-text";
import type { CellEditorProps } from "./editor-props";
import { InlineInput } from "./inline-input";

export function TextEditor({ row, column, draft, onSave, onDone }: CellEditorProps) {
  return <InlineInput label={column.label} initial={cellText(row, column)} draft={draft} multiline parse={cleanText} onSave={onSave} onDone={onDone} />;
}
