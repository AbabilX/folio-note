import { addOption, MOST_OPTIONS } from "../../model/option-edits";
import { readValue } from "../../model/read-value";
import { OptionChip } from "../option-chip";
import { ChoicePicker } from "./choice-picker";
import type { CellEditorProps } from "./editor-props";

function chosenIds({ row, column }: Pick<CellEditorProps, "row" | "column">): number[] {
  const value = readValue(row, column);
  if (value.kind === "multi_select") return value.options.map((option) => option.id);
  return value.kind === "select" && value.option ? [value.option.id] : [];
}

export function OptionEditor({ row, column, draft, onSave, onDone, onSaveOptions }: CellEditorProps) {
  const many = column.kind === "multi_select";
  const chosen = chosenIds({ row, column });
  const canCreate = onSaveOptions !== undefined && column.options.length < MOST_OPTIONS;
  const choices = column.options.map((option) => ({ key: String(option.id), label: option.name, chip: <OptionChip {...option} /> }));

  function toggle(id: number) {
    const isChosen = chosen.includes(id);
    if (!many) return onSave(isChosen ? null : String(id));
    const next = isChosen ? chosen.filter((other) => other !== id) : [...chosen, id];
    onSave(next.length > 0 ? JSON.stringify(next) : null);
  }

  function create(name: string) {
    const made = addOption(column.options, name);
    if (!made) return;
    onSaveOptions?.(made.options);
    toggle(made.added.id);
  }

  return (
    <ChoicePicker
      label={column.label}
      choices={choices}
      chosen={chosen.map(String)}
      many={many}
      draft={draft}
      onToggle={(key) => toggle(Number(key))}
      onCreate={canCreate ? create : undefined}
      onDone={onDone}
    />
  );
}
