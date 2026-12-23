import { useState } from "react";
import type { DatabaseField, FieldKind } from "../../../lib/types";
import { TEXT_SUGGESTIONS_OFF } from "../../editor/text-suggestions/no-text-suggestions";
import { cleanName } from "../model/clean-text";
import type { Column } from "../model/field-ref";
import { NAME_LIMIT, uniqueName } from "../model/view-kinds";
import { MenuButton } from "../popup/menu-button";
import { useDatabaseStore } from "../store";
import { columnIcon } from "./column-icon";
import { FIELD_KINDS } from "./field-kinds";

interface AddFieldPanelProps {
  databaseId: number;
  columns: Column[];
  onAdded: (field: DatabaseField | null) => void;
}

export function AddFieldPanel({ databaseId, columns, onAdded }: AddFieldPanelProps) {
  const [draft, setDraft] = useState("");

  async function add(kind: FieldKind, label: string) {
    const taken = columns.map((column) => column.label);
    const name = uniqueName(cleanName(draft, NAME_LIMIT) || label, taken, NAME_LIMIT);
    onAdded(await useDatabaseStore.getState().addField(databaseId, name, kind));
  }

  return (
    <>
      <div className="db-popup-pad">
        <input
          {...TEXT_SUGGESTIONS_OFF}
          className="prop-input"
          aria-label="Property name"
          placeholder="Property name"
          data-autofocus
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          onKeyDown={(event) => {
            if (event.key !== "Enter" || event.nativeEvent.isComposing) return;
            event.preventDefault();
            void add("text", "Text");
          }}
        />
      </div>
      <div className="pm-heading">Type</div>
      {FIELD_KINDS.map(({ kind, label, icon }) => (
        <MenuButton key={kind} icon={columnIcon(icon)} label={label} onPick={() => void add(kind, label)} />
      ))}
    </>
  );
}
