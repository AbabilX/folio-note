import type { DatabaseViewInfo, ViewKind } from "../../../lib/types";
import type { Column } from "../model/field-ref";
import { parseViewConfig, serialiseViewConfig } from "../model/view-config";
import { configForKind, NAME_LIMIT, startingConfig, uniqueName, VIEW_KINDS } from "../model/view-kinds";
import type { DatabaseStore } from "../store/database-store";

export type ViewStore = Pick<DatabaseStore, "addView" | "moveView" | "deleteView">;

export interface ViewContext {
  databaseId: number;
  views: DatabaseViewInfo[];
  columns: Column[];
  store: ViewStore;
  onSelect: (viewId: number) => void;
}

const kindLabel = (kind: ViewKind) => VIEW_KINDS.find((one) => one.kind === kind)?.label ?? "View";
const freeName = (name: string, views: DatabaseViewInfo[]) => uniqueName(name, views.map((view) => view.name), NAME_LIMIT);

function copiedConfig({ config, kind }: DatabaseViewInfo, columns: Column[]): string {
  return serialiseViewConfig(configForKind(parseViewConfig(config, columns, kind), columns));
}

export async function addNewView(kind: ViewKind, { databaseId, views, columns, store, onSelect }: ViewContext) {
  const config = serialiseViewConfig(startingConfig(kind, columns));
  const made = await store.addView(databaseId, kind, freeName(kindLabel(kind), views), config);
  if (made) onSelect(made.id);
}

export async function duplicateView(view: DatabaseViewInfo, { databaseId, views, columns, store, onSelect }: ViewContext) {
  const made = await store.addView(databaseId, view.kind, freeName(view.name, views), copiedConfig(view, columns));
  if (!made) return;
  await store.moveView(databaseId, made.id, views.indexOf(view) + 1);
  onSelect(made.id);
}

export async function changeViewKind(view: DatabaseViewInfo, kind: ViewKind, { databaseId, views, columns, store, onSelect }: ViewContext) {
  if (kind === view.kind) return;
  const others = views.filter((other) => other !== view);
  const isPlainName = new RegExp(`^${kindLabel(view.kind)}( \\d+)?$`).test(view.name);
  const name = isPlainName ? freeName(kindLabel(kind), others) : view.name;
  const made = await store.addView(databaseId, kind, name, copiedConfig(view, columns));
  if (!made) return;
  await store.moveView(databaseId, made.id, views.indexOf(view));
  onSelect(made.id);
  await store.deleteView(databaseId, view.id);
}

export async function deleteView(view: DatabaseViewInfo, { databaseId, views, store, onSelect }: ViewContext) {
  const place = views.indexOf(view);
  const neighbour = views[place + 1] ?? views[place - 1];
  if (!neighbour) return;
  onSelect(neighbour.id);
  await store.deleteView(databaseId, view.id);
}
