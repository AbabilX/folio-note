import { useState } from "react";
import { TEXT_SUGGESTIONS_OFF } from "../../editor/text-suggestions/no-text-suggestions";
import type { Column } from "../model/field-ref";
import { textKey } from "../model/text-key";
import { MenuButton } from "../popup/menu-button";
import { columnIcon } from "./column-icon";

const SEARCH_FROM = 8;

export function FieldList({ columns, onPick }: { columns: Column[]; onPick: (column: Column) => void }) {
  const [query, setQuery] = useState("");
  const wanted = textKey(query.trim());
  const found = columns.filter((column) => textKey(column.label).includes(wanted));

  return (
    <>
      {columns.length >= SEARCH_FROM && (
        <div className="db-popup-pad">
          <input
            {...TEXT_SUGGESTIONS_OFF}
            className="prop-input"
            aria-label="Find a property"
            placeholder="Find a property"
            data-autofocus
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            onKeyDown={(event) => {
              if (event.key !== "Enter" || event.nativeEvent.isComposing || !found[0]) return;
              event.preventDefault();
              onPick(found[0]);
            }}
          />
        </div>
      )}
      {found.map((column) => (
        <MenuButton key={column.ref} icon={columnIcon(column.icon)} label={column.label} onPick={() => onPick(column)} />
      ))}
      {found.length === 0 && <p className="pm-empty">Nothing found</p>}
    </>
  );
}
