import { ArrowDown02Icon, ArrowUp02Icon, Cancel01Icon, FilterHorizontalIcon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon, type IconSvgElement } from "@hugeicons/react";
import { findColumn, type Column } from "../model/field-ref";
import type { Sort, ViewConfig } from "../model/view-config";
import { describeFilter } from "./model/filter-text";
import "./active-rules.css";

interface ActiveRulesProps {
  config: ViewConfig;
  columns: Column[];
  locked: boolean;
  onConfig: (config: ViewConfig) => void;
  onEditFilters: () => void;
}

export function ActiveRules({ config, columns, locked, onConfig, onEditFilters }: ActiveRulesProps) {
  const { filters, sorts } = config;
  if (filters.length === 0 && sorts.length === 0) return null;

  function turn(sort: Sort) {
    const direction: Sort["direction"] = sort.direction === "asc" ? "desc" : "asc";
    onConfig({ ...config, sorts: sorts.map((other) => (other === sort ? { ...sort, direction } : other)) });
  }

  return (
    <div className="db-rules" aria-label="Sorts and filters in use" role="group">
      {sorts.map((sort) => {
        const label = findColumn(columns, sort.field)?.label ?? "";
        return (
          <RuleChip
            key={`sort-${sort.field}`}
            icon={sort.direction === "asc" ? ArrowUp02Icon : ArrowDown02Icon}
            text={label}
            hint={`Sorted by ${label}, ${sort.direction === "asc" ? "ascending" : "descending"}`}
            locked={locked}
            onPress={() => turn(sort)}
            onRemove={() => onConfig({ ...config, sorts: sorts.filter((other) => other !== sort) })}
          />
        );
      })}
      {filters.map((filter) => {
        const text = describeFilter(filter, columns);
        return (
          <RuleChip
            key={`filter-${filter.id}`}
            icon={FilterHorizontalIcon}
            text={text}
            hint={text}
            locked={locked}
            onPress={onEditFilters}
            onRemove={() => onConfig({ ...config, filters: filters.filter((other) => other !== filter) })}
          />
        );
      })}
    </div>
  );
}

interface RuleChipProps {
  icon: IconSvgElement;
  text: string;
  hint: string;
  locked: boolean;
  onPress: () => void;
  onRemove: () => void;
}

function RuleChip({ icon, text, hint, locked, onPress, onRemove }: RuleChipProps) {
  return (
    <span className="db-rule-chip">
      <button type="button" className="db-rule-text" title={hint} aria-label={hint} disabled={locked} onClick={onPress}>
        <HugeiconsIcon icon={icon} size={13} strokeWidth={1.8} aria-hidden="true" />
        <span className="db-text">{text}</span>
      </button>
      {!locked && (
        <button type="button" className="db-rule-remove" aria-label={`Remove: ${hint}`} title="Remove" onClick={onRemove}>
          <HugeiconsIcon icon={Cancel01Icon} size={11} strokeWidth={2} />
        </button>
      )}
    </span>
  );
}
