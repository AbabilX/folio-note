import { Add01Icon, Cancel01Icon, Delete02Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { useState } from "react";
import { FieldList } from "../fields/field-list";
import { findColumn, type Column, type FieldRef } from "../model/field-ref";
import type { Sort, ViewConfig } from "../model/view-config";
import { DatabasePopup } from "../popup";
import { MenuButton } from "../popup/menu-button";

interface SortPanelProps {
  config: ViewConfig;
  columns: Column[];
  onConfig: (config: ViewConfig) => void;
  onClose: () => void;
}

export function SortPanel({ config, columns, onConfig, onClose }: SortPanelProps) {
  const { sorts } = config;
  const [picking, setPicking] = useState(sorts.length === 0);
  const save = (next: Sort[]) => onConfig({ ...config, sorts: next });
  const change = (index: number, next: Partial<Sort>) => save(sorts.map((sort, place) => (place === index ? { ...sort, ...next } : sort)));
  const isFree = (ref: FieldRef) => !sorts.some((sort) => sort.field === ref);
  const free = columns.filter(({ ref }) => isFree(ref));

  if (picking) {
    return (
      <DatabasePopup label="Sort by" page="fields" onClose={onClose}>
        <div className="pm-heading">Sort by</div>
        <FieldList
          columns={free}
          onPick={({ ref }) => {
            save([...sorts, { field: ref, direction: "asc" }]);
            setPicking(false);
          }}
        />
      </DatabasePopup>
    );
  }

  return (
    <DatabasePopup label="Sorts" page="sorts" width={320} onClose={onClose}>
      {sorts.map((sort, index) => (
        <div key={sort.field} className="db-rule">
          <select className="db-select" aria-label="Property" value={sort.field} onChange={(event) => change(index, { field: event.target.value as FieldRef })}>
            {columns
              .filter(({ ref }) => ref === sort.field || isFree(ref))
              .map(({ ref, label }) => (
                <option key={ref} value={ref}>
                  {label}
                </option>
              ))}
          </select>
          <select className="db-select" aria-label="Direction" value={sort.direction} onChange={(event) => change(index, { direction: event.target.value === "desc" ? "desc" : "asc" })}>
            <option value="asc">Ascending</option>
            <option value="desc">Descending</option>
          </select>
          <button type="button" className="db-icon-button" aria-label={`Remove sort by ${findColumn(columns, sort.field)?.label}`} title="Remove sort" onClick={() => save(sorts.filter((other) => other !== sort))}>
            <HugeiconsIcon icon={Cancel01Icon} size={13} strokeWidth={2} />
          </button>
        </div>
      ))}
      {free.length > 0 && <MenuButton icon={Add01Icon} label="Add a sort" onPick={() => setPicking(true)} />}
      {sorts.length > 0 && <MenuButton icon={Delete02Icon} label="Clear sorts" danger onPick={() => (save([]), onClose())} />}
    </DatabasePopup>
  );
}
