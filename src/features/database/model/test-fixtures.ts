import type { DatabaseField, DatabaseRow, FieldKind, FieldOption } from "../../../lib/types";

export function makeOption(id: number, name: string): FieldOption {
  return { id, name, color: "blue" };
}

export function makeField(id: number, kind: FieldKind, name = `Field ${id}`, options: FieldOption[] = []): DatabaseField {
  return { id, database_id: 1, name, kind, options, position: id };
}

export function makeRow(id: number, title: string, patch: Partial<DatabaseRow> = {}): DatabaseRow {
  return {
    node: {
      id,
      space_id: 1,
      parent_id: 1,
      kind: "page",
      title,
      icon: "",
      position: id,
      attachment_id: null,
      updated_at: Date.UTC(2026, 0, 15, 12),
      favorite_at: null,
      trashed_at: null,
      locked: false,
      layout: "",
    },
    tags: [],
    status: "",
    date: null,
    url: null,
    values: {},
    preview: "",
    image: null,
    ...patch,
  };
}

export const FIELDS: DatabaseField[] = [
  makeField(1, "text", "Note"),
  makeField(2, "number", "Cost"),
  makeField(3, "select", "Priority", [makeOption(1, "High"), makeOption(2, "Low")]),
  makeField(4, "multi_select", "Labels", [makeOption(1, "Red"), makeOption(2, "Green")]),
  makeField(5, "date", "Due"),
  makeField(6, "checkbox", "Done"),
  makeField(7, "url", "Site"),
];
