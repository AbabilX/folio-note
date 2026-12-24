import { useRef, useState } from "react";
import type { DatabaseRow, RowFields as RowFieldsData, TreeNode } from "../../../../lib/types";
import { localDate } from "../../../daily-note/model/local-clock";
import { CellEditor, type EditStep } from "../../../database/cells/editors";
import { ColumnIcon } from "../../../database/fields/column-icon";
import { listColumns, type Column } from "../../../database/model/field-ref";
import { FieldValue } from "./field-value";
import { useRowFields } from "./use-row-fields";
import "./row-fields.css";

interface FieldLinesProps {
  data: RowFieldsData;
  locked: boolean;
  onValue: (fieldId: number, value: string | null) => void;
  onOptions: ReturnType<typeof useRowFields>["setOptions"];
}

export function asDatabaseRow(node: TreeNode, values: RowFieldsData["values"]): DatabaseRow {
  return { node, values, tags: [], status: "", date: null, url: null, preview: "", image: null };
}

export function FieldLines({ data: { database, fields, values }, locked, onValue, onOptions }: FieldLinesProps) {
  const [editing, setEditing] = useState<number | null>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const columns = listColumns(fields).filter((column): column is Column & { fieldId: number } => column.fieldId !== null);
  const row = asDatabaseRow(database, values);

  function finish(place: number, step: EditStep) {
    setEditing(null);
    if (step === "leave") return;
    const next = place + (step === "right" ? 1 : step === "left" ? -1 : 0);
    const target = columns[next] ?? columns[place];
    listRef.current?.querySelector<HTMLElement>(`[data-field="${target.fieldId}"]`)?.focus();
  }

  return (
    <div ref={listRef} className="row-fields" role="group" aria-label="Fields">
      {columns.map((column, place) => {
        const { fieldId, kind, label } = column;
        const save = (value: string | null) => onValue(fieldId, value);
        return (
          <div key={fieldId} className="row-field">
            <span className="row-field-name" title={label}>
              <ColumnIcon name={column.icon} />
              <span>{label}</span>
            </span>
            <FieldValue
              row={row}
              column={column}
              locked={locked}
              onPress={() => (kind === "checkbox" ? save(values[fieldId] === "1" ? null : "1") : setEditing(fieldId))}
              onClear={() => save(null)}
              editor={
                !locked && editing === fieldId ? (
                  <CellEditor
                    row={row}
                    column={column}
                    draft={null}
                    today={localDate(new Date())}
                    onSave={save}
                    onDone={(step) => finish(place, step)}
                    onSaveOptions={database.locked ? undefined : (options) => onOptions(fieldId, options)}
                  />
                ) : null
              }
            />
          </div>
        );
      })}
    </div>
  );
}

export function RowFields({ pageId, locked }: { pageId: number; locked: boolean }) {
  const { fields, setValue, setOptions } = useRowFields(pageId);
  if (!fields || fields.fields.length === 0) return null;
  return <FieldLines data={fields} locked={locked} onValue={setValue} onOptions={setOptions} />;
}
