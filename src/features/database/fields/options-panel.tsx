import { useState } from "react";
import type { FieldOption } from "../../../lib/types";
import { TEXT_SUGGESTIONS_OFF } from "../../editor/text-suggestions/no-text-suggestions";
import { useDragReorder } from "../drag-reorder/use-drag-reorder";
import type { Column } from "../model/field-ref";
import { addOption, changeOption, MOST_OPTIONS, removeOption } from "../model/option-edits";
import { ConfirmPanel } from "../popup/confirm-panel";
import { useDatabaseStore } from "../store";
import { reorder } from "../../sidebar/essentials/drag/sort-math";
import { OptionRow } from "./option-row";
import "./fields.css";

export function OptionsPanel({ databaseId, column }: { databaseId: number; column: Column }) {
  const [draft, setDraft] = useState("");
  const [removing, setRemoving] = useState<FieldOption | null>(null);
  const { options, fieldId, label } = column;
  const isKnown = draft.trim() !== "" && addOption(options, draft) === null;
  const drag = useDragReorder({ axis: "y", onMove: (from, to) => save(reorder(options, from, to)) });

  function save(next: FieldOption[] | null): boolean {
    if (!next || fieldId === null) return false;
    void useDatabaseStore.getState().updateField(databaseId, fieldId, label, next);
    return true;
  }

  function add() {
    const made = addOption(options, draft);
    if (!made) return;
    save(made.options);
    setDraft("");
  }

  if (removing) {
    return (
      <ConfirmPanel
        question={`Delete “${removing.name}”?`}
        detail="It is removed from every row that uses it."
        confirm="Delete"
        onCancel={() => setRemoving(null)}
        onConfirm={() => {
          save(removeOption(options, removing.id));
          setRemoving(null);
        }}
      />
    );
  }

  return (
    <>
      {options.length === 0 && <p className="db-popup-note">No options yet. Type the first one.</p>}
      {options.map((option, index) => (
        <OptionRow
          key={option.id}
          option={option}
          dragHandle={drag.handleProps(index)}
          dropTarget={drag.targetProps(index, options.length)}
          onChange={(change) => save(changeOption(options, option.id, change))}
          onRemove={() => setRemoving(option)}
        />
      ))}
      {options.length < MOST_OPTIONS && (
        <div className="db-popup-pad">
          <input
            {...TEXT_SUGGESTIONS_OFF}
            className="prop-input"
            aria-label="New option"
            placeholder="New option, then Enter"
            data-autofocus
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            onKeyDown={(event) => {
              if (event.key !== "Enter" || event.nativeEvent.isComposing) return;
              event.preventDefault();
              add();
            }}
          />
        </div>
      )}
      {isKnown && <p className="db-popup-note db-popup-problem">This option is already there.</p>}
    </>
  );
}
