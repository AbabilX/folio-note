import { toWebLink } from "../../../editor/page-properties/link-value";
import { cellText } from "../../model/cell-text";
import type { CellEditorProps } from "./editor-props";
import { InlineInput } from "./inline-input";

const parseLink = (typed: string) => (typed.trim() ? (toWebLink(typed) ?? undefined) : null);

export function LinkEditor({ row, column, draft, onSave, onDone }: CellEditorProps) {
  return (
    <InlineInput
      label={column.label}
      initial={cellText(row, column)}
      draft={draft}
      parse={parseLink}
      refusal="Enter a web address (http or https)."
      onSave={onSave}
      onDone={onDone}
    />
  );
}
