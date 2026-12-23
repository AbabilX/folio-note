import { Add01Icon, Cancel01Icon, Delete02Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { useState } from "react";
import { FieldList } from "../fields/field-list";
import { findColumn, type Column } from "../model/field-ref";
import { needsValue, operatorsFor, type FilterOp } from "../model/filter-operators";
import type { Filter, ViewConfig } from "../model/view-config";
import { DatabasePopup } from "../popup";
import { MenuButton } from "../popup/menu-button";
import { FilterValue } from "./filter-value";
import { changeFilterField, changeFilterOp, newFilter } from "./model/filter-text";

interface FilterPanelProps {
  config: ViewConfig;
  columns: Column[];
  tags: string[];
  onConfig: (config: ViewConfig) => void;
  onClose: () => void;
}

export function FilterPanel({ config, columns, tags, onConfig, onClose }: FilterPanelProps) {
  const { filters, match } = config;
  const [picking, setPicking] = useState(filters.length === 0);
  const save = (next: Filter[]) => onConfig({ ...config, filters: next });
  const replace = (changed: Filter) => save(filters.map((filter) => (filter.id === changed.id ? changed : filter)));

  if (picking) {
    return (
      <DatabasePopup label="Filter by" page="fields" onClose={onClose}>
        <div className="pm-heading">Filter by</div>
        <FieldList
          columns={columns}
          onPick={(column) => {
            save([...filters, newFilter(filters, column)]);
            setPicking(false);
          }}
        />
      </DatabasePopup>
    );
  }

  return (
    <DatabasePopup label="Filters" page="filters" width={340} onClose={onClose}>
      {filters.length > 1 && (
        <label className="db-match">
          Show rows that match
          <select className="db-select" aria-label="Match" value={match} onChange={(event) => onConfig({ ...config, match: event.target.value === "any" ? "any" : "all" })}>
            <option value="all">all filters</option>
            <option value="any">any filter</option>
          </select>
        </label>
      )}
      {filters.map((filter) => (
        <FilterRow key={filter.id} filter={filter} columns={columns} tags={tags} onChange={replace} onRemove={() => save(filters.filter((other) => other !== filter))} />
      ))}
      <MenuButton icon={Add01Icon} label="Add a filter" onPick={() => setPicking(true)} />
      {filters.length > 0 && <MenuButton icon={Delete02Icon} label="Clear filters" danger onPick={() => (save([]), onClose())} />}
    </DatabasePopup>
  );
}

interface FilterRowProps {
  filter: Filter;
  columns: Column[];
  tags: string[];
  onChange: (filter: Filter) => void;
  onRemove: () => void;
}

function FilterRow({ filter, columns, tags, onChange, onRemove }: FilterRowProps) {
  const column = findColumn(columns, filter.field);
  if (!column) return null;
  return (
    <div className="db-rule">
      <select
        className="db-select"
        aria-label="Property"
        value={filter.field}
        onChange={(event) => onChange(changeFilterField(filter, findColumn(columns, event.target.value) ?? column))}
      >
        {columns.map(({ ref, label }) => (
          <option key={ref} value={ref}>
            {label}
          </option>
        ))}
      </select>
      <select className="db-select" aria-label="Condition" value={filter.op} onChange={(event) => onChange(changeFilterOp(filter, event.target.value as FilterOp))}>
        {operatorsFor(column.kind).map(({ op, label }) => (
          <option key={op} value={op}>
            {label}
          </option>
        ))}
      </select>
      <button type="button" className="db-icon-button" aria-label="Remove filter" title="Remove filter" onClick={onRemove}>
        <HugeiconsIcon icon={Cancel01Icon} size={13} strokeWidth={2} />
      </button>
      {needsValue(filter.op) && <FilterValue column={column} value={filter.value} tags={tags} onChange={(value) => onChange({ ...filter, value })} />}
    </div>
  );
}
