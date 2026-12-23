import { shownTitle } from "../../../editor/page-title/blank-title";
import { cleanLine } from "../../model/clean-text";
import type { CellEditorProps } from "./editor-props";
import { InlineInput } from "./inline-input";

export function TitleEditor({ row, column, draft, onSave, onDone }: CellEditorProps) {
  return <InlineInput label={column.label} initial={shownTitle(row.node.title)} draft={draft} parse={cleanLine} onSave={onSave} onDone={onDone} />;
}
