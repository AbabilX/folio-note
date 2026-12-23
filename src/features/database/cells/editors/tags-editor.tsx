import { addTags } from "../../../editor/page-properties/properties-model";
import { useTagSuggestions } from "../../../editor/page-properties/use-tag-suggestions";
import { textKey } from "../../model/text-key";
import { TagChip } from "../option-chip";
import { ChoicePicker } from "./choice-picker";
import type { CellEditorProps } from "./editor-props";

export function TagsEditor({ row, column, draft, onSave, onDone }: CellEditorProps) {
  const { tags } = row;
  const known = useTagSuggestions(row.node.space_id).map((found) => found.tag);
  const own = new Set(tags.map(textKey));
  const all = [...tags, ...known.filter((tag) => !own.has(textKey(tag)))];
  const save = (next: string[]) => onSave(next.length > 0 ? JSON.stringify(next) : null);

  return (
    <ChoicePicker
      label={column.label}
      choices={all.map((tag) => ({ key: tag, label: tag, chip: <TagChip tag={tag} /> }))}
      chosen={tags}
      many
      draft={draft}
      onToggle={(tag) => save(tags.includes(tag) ? tags.filter((other) => other !== tag) : [...tags, tag])}
      onCreate={(typed) => save(addTags(tags, typed) ?? tags)}
      onDone={onDone}
    />
  );
}
