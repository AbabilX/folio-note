import type { DatabaseField, FieldKind, FieldOption, ViewKind } from "../../../lib/types";
import { listColumns, type Column } from "../model/field-ref";
import { parseViewConfig, serialiseViewConfig } from "../model/view-config";
import type { QuickStart, QuickStartField, QuickStartView } from "./quick-starts";

export interface QuickStartStore {
  addField: (name: string, kind: FieldKind) => Promise<DatabaseField | null>;
  setOptions: (fieldId: number, name: string, options: FieldOption[]) => Promise<void>;
  changeFirstView: (name: string, config: string) => Promise<void>;
  addView: (kind: ViewKind, name: string, config: string) => Promise<unknown>;
}

function viewConfig({ kind, shown }: QuickStartView, columns: Column[]): string {
  const order = shown.flatMap((label) => columns.find((column) => column.label === label)?.ref ?? []);
  const hidden = columns.map((column) => column.ref).filter((ref) => !order.includes(ref));
  const start = { order, hidden, group: "status", dateField: "date" };
  return serialiseViewConfig(parseViewConfig(JSON.stringify(start), columns, kind));
}

async function makeField({ name, kind, options }: QuickStartField, store: QuickStartStore): Promise<DatabaseField | null> {
  const field = await store.addField(name, kind);
  if (!field || !options) return field;
  const numbered = options.map(([optionName, color], index) => ({ id: index + 1, name: optionName, color }));
  await store.setOptions(field.id, name, numbered);
  return field;
}

export async function applyQuickStart({ fields, views }: QuickStart, store: QuickStartStore): Promise<void> {
  const made: DatabaseField[] = [];
  for (const field of fields) {
    const saved = await makeField(field, store);
    if (!saved) return;
    made.push(saved);
  }
  const columns = listColumns(made);
  const [first, ...others] = views;
  await store.changeFirstView(first.name, viewConfig(first, columns));
  for (const view of others) await store.addView(view.kind, view.name, viewConfig(view, columns));
}
