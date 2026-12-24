import type { KeyboardEvent, ReactNode } from "react";
import type { DatabaseRow } from "../../../../lib/types";
import { CellContent } from "../../../database/cells/cell-content";
import { cellText } from "../../../database/model/cell-text";
import type { Column } from "../../../database/model/field-ref";

const WRITTEN_IN_PLACE = ["text", "number", "url"];

interface FieldValueProps {
  row: DatabaseRow;
  column: Column;
  locked: boolean;
  editor: ReactNode;
  onPress: () => void;
  onClear: () => void;
}

export function FieldValue({ row, column, locked, editor, onPress, onClear }: FieldValueProps) {
  const text = cellText(row, column);
  const isWriting = editor && WRITTEN_IN_PLACE.includes(column.kind);
  const isBlank = !text && column.kind !== "checkbox";

  function handleKeys(event: KeyboardEvent<HTMLDivElement>) {
    if (event.target !== event.currentTarget || event.metaKey || event.ctrlKey || event.altKey) return;
    const action = { Enter: onPress, " ": onPress, Backspace: onClear, Delete: onClear }[event.key];
    if (!action) return;
    event.preventDefault();
    action();
  }

  const content = isBlank ? <span className="row-field-empty">Empty</span> : <CellContent row={row} column={column} />;
  if (locked) return <div className="row-field-value">{content}</div>;
  return (
    <div
      className="row-field-value row-field-editable"
      role={editor ? undefined : "button"}
      tabIndex={0}
      data-field={column.fieldId}
      aria-label={`${column.label}: ${text || (column.kind === "checkbox" ? "No" : "Empty")}`}
      onClick={editor ? undefined : onPress}
      onKeyDown={handleKeys}
    >
      {!isWriting && content}
      {editor}
    </div>
  );
}
