import type { DatabaseField, FieldKind, FieldOption } from "../../../lib/types";

export type BuiltInRef = "title" | "status" | "date" | "tags" | "url" | "edited";
export type FieldRef = BuiltInRef | `f:${number}`;
export type ColumnKind = FieldKind | "title" | "status" | "tags" | "edited";

export interface Column {
  ref: FieldRef;
  label: string;
  kind: ColumnKind;
  icon: string;
  fieldId: number | null;
  options: FieldOption[];
}

const ICONS: Record<ColumnKind, string> = {
  title: "File01Icon",
  status: "CheckmarkCircle02Icon",
  tags: "Tag01Icon",
  edited: "Clock01Icon",
  text: "TextIcon",
  number: "HashtagIcon",
  select: "ArrowDown01Icon",
  multi_select: "CheckListIcon",
  date: "Calendar03Icon",
  checkbox: "CheckmarkSquare02Icon",
  url: "Link01Icon",
};

export function fieldRef(fieldId: number): FieldRef {
  return `f:${fieldId}`;
}

function builtIn(ref: BuiltInRef, label: string, kind: ColumnKind): Column {
  return { ref, label, kind, icon: ICONS[kind], fieldId: null, options: [] };
}

function fromField(field: DatabaseField): Column {
  const { id, name, kind, options } = field;
  return { ref: fieldRef(id), label: name, kind, icon: ICONS[kind], fieldId: id, options };
}

export function listColumns(fields: DatabaseField[]): Column[] {
  return [
    builtIn("title", "Name", "title"),
    builtIn("status", "Status", "status"),
    builtIn("date", "Date", "date"),
    builtIn("tags", "Tags", "tags"),
    builtIn("url", "Link", "url"),
    ...[...fields].sort((left, right) => left.position - right.position).map(fromField),
    builtIn("edited", "Edited", "edited"),
  ];
}

export function findColumn(columns: Column[], ref: string | null): Column | undefined {
  return columns.find((column) => column.ref === ref);
}
