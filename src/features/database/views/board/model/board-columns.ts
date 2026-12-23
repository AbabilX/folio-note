import type { RowGroup } from "../../../model/group-rows";
import type { ViewConfig } from "../../../model/view-config";

export interface BoardColumnData extends RowGroup {
  id: string;
  folded: boolean;
}

export function toggleKey(keys: string[] | undefined, key: string): string[] {
  const found = keys ?? [];
  return found.includes(key) ? found.filter((other) => other !== key) : [...found, key];
}

export function boardColumns(groups: RowGroup[], ref: string, { hiddenGroups = [], foldedGroups = [] }: Pick<ViewConfig, "hiddenGroups" | "foldedGroups">) {
  const all: BoardColumnData[] = groups.map((group) => {
    const id = `${ref}:${group.key}`;
    return { ...group, id, folded: group.rows.length === 0 && foldedGroups.includes(id) };
  });
  return {
    shown: all.filter((column) => !hiddenGroups.includes(column.id)),
    hidden: all.filter((column) => hiddenGroups.includes(column.id)),
  };
}
