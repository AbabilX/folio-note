import type { Column } from "../../model/field-ref";

export type HeaderActionId = "options" | "sort-asc" | "sort-desc" | "filter" | "move-left" | "move-right" | "hide" | "delete";

export interface HeaderAction {
  id: HeaderActionId;
  label: string;
}

interface ColumnPlace {
  index: number;
  count: number;
  locked: boolean;
}

export function headerActions({ kind, fieldId }: Column, { index, count, locked }: ColumnPlace): HeaderAction[] {
  if (locked) return [];
  const isTitle = kind === "title";
  const actions: (HeaderAction | false)[] = [
    (kind === "select" || kind === "multi_select") && { id: "options", label: "Edit options" },
    { id: "sort-asc", label: "Sort ascending" },
    { id: "sort-desc", label: "Sort descending" },
    { id: "filter", label: "Filter by this" },
    !isTitle && index > 1 && { id: "move-left", label: "Move left" },
    !isTitle && index < count - 1 && { id: "move-right", label: "Move right" },
    !isTitle && { id: "hide", label: "Hide" },
    fieldId !== null && { id: "delete", label: "Delete property" },
  ];
  return actions.filter((action): action is HeaderAction => action !== false);
}
