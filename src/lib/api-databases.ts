import { invoke } from "@tauri-apps/api/core";
import type { DatabaseField, DatabaseSnapshot, DatabaseViewInfo, FieldKind, FieldOption, RowFields, TreeNode, ViewKind } from "./types";

export const databases = {
  list: () => invoke<number[]>("list_databases"),
  create: (spaceId: number, parentId: number | null, title: string) => invoke<TreeNode>("create_database", { spaceId, parentId, title }),
  makeFromPage: (pageId: number) => invoke<TreeNode>("make_database", { pageId }),
  get: (pageId: number) => invoke<DatabaseSnapshot>("get_database", { pageId }),
  rowFields: (pageId: number) => invoke<RowFields | null>("get_row_fields", { pageId }),
  setValue: (pageId: number, fieldId: number, value: string | null) => invoke<void>("set_row_value", { pageId, fieldId, value }),

  addField: (databaseId: number, name: string, kind: FieldKind) => invoke<DatabaseField>("add_database_field", { databaseId, name, kind }),
  updateField: (id: number, name: string, options: FieldOption[]) => invoke<DatabaseField>("update_database_field", { id, name, options }),
  moveField: (id: number, index: number) => invoke<void>("move_database_field", { id, index }),
  deleteField: (id: number) => invoke<void>("delete_database_field", { id }),

  addView: (databaseId: number, kind: ViewKind, name: string, config: string) => invoke<DatabaseViewInfo>("add_database_view", { databaseId, kind, name, config }),
  updateView: (id: number, name: string, config: string) => invoke<DatabaseViewInfo>("update_database_view", { id, name, config }),
  moveView: (id: number, index: number) => invoke<void>("move_database_view", { id, index }),
  deleteView: (id: number) => invoke<void>("delete_database_view", { id }),
};
