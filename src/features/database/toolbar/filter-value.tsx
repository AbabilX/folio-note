import { STATUS_OPTIONS } from "../../editor/page-properties/status-options";
import { TEXT_SUGGESTIONS_OFF } from "../../editor/text-suggestions/no-text-suggestions";
import type { Column } from "../model/field-ref";

interface FilterValueProps {
  column: Column;
  value: string;
  tags: string[];
  onChange: (value: string) => void;
}

const CHECKED = [{ value: "1", label: "Checked" }, { value: "0", label: "Unchecked" }];

function choicesFor({ kind, options }: Column, tags: string[]): { value: string; label: string }[] | null {
  if (kind === "status") return STATUS_OPTIONS;
  if (kind === "checkbox") return CHECKED;
  if (kind === "tags") return tags.map((tag) => ({ value: tag, label: tag }));
  if (kind === "select" || kind === "multi_select") return options.map((option) => ({ value: String(option.id), label: option.name }));
  return null;
}

export function FilterValue({ column, value, tags, onChange }: FilterValueProps) {
  const choices = choicesFor(column, tags);
  const label = `Value for ${column.label}`;
  if (choices) {
    const isKnown = choices.some((choice) => choice.value === value);
    return (
      <select className="db-select" aria-label={label} value={isKnown ? value : ""} onChange={(event) => onChange(event.target.value)}>
        {!isKnown && <option value="">Choose…</option>}
        {choices.map((choice) => (
          <option key={choice.value} value={choice.value}>
            {choice.label}
          </option>
        ))}
      </select>
    );
  }
  const isDate = column.kind === "date" || column.kind === "edited";
  return (
    <input
      {...TEXT_SUGGESTIONS_OFF}
      className="db-select"
      type={isDate ? "date" : "text"}
      inputMode={column.kind === "number" ? "decimal" : undefined}
      aria-label={label}
      placeholder="Value"
      value={value}
      onChange={(event) => onChange(event.target.value)}
    />
  );
}
