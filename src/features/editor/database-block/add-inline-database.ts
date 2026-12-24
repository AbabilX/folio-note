import type { Editor } from "@tiptap/core";
import { databases } from "../../../lib/api-databases";
import type { ViewKind } from "../../../lib/types";
import { useToastStore } from "../../../stores/toast-store";
import { useTreeStore } from "../../../stores/tree-store";
import { listColumns } from "../../database/model/field-ref";
import { serialiseViewConfig } from "../../database/model/view-config";
import { startingConfig, VIEW_KINDS } from "../../database/model/view-kinds";
import { makeDatabase } from "../../new-item/create-database";
import { pageSpaceId } from "../page-properties/page-space-id";
import { insertDatabaseBlock } from "./insert-database-block";

async function startWithView(databaseId: number, kind: ViewKind) {
  if (kind === "table") return;
  const { views } = await databases.get(databaseId);
  const name = VIEW_KINDS.find((one) => one.kind === kind)?.label ?? "View";
  await databases.addView(databaseId, kind, name, serialiseViewConfig(startingConfig(kind, listColumns([]))));
  for (const view of views) await databases.deleteView(view.id);
}

export async function addInlineDatabase(editor: Editor, pageId: number, kind: ViewKind) {
  const spaceId = pageSpaceId(useTreeStore.getState(), pageId);
  if (spaceId === null) return;
  try {
    const database = await makeDatabase(spaceId, pageId);
    await startWithView(database.id, kind);
    if (editor.isEditable) insertDatabaseBlock(editor, database.id, database.title);
  } catch (error) {
    useToastStore.getState().show(String(error));
  }
}
