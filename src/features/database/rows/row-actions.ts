import type { DatabaseRow } from "../../../lib/types";
import { copyLink } from "../../page-menu/actions/copy-actions";
import { openNode } from "../../quick-switcher/open-node";
import { useDatabaseStore } from "../store";

export type RowActionId = "open" | "open-beside" | "duplicate" | "copy-link" | "trash";

export function openRowBeside({ node }: DatabaseRow) {
  openNode(node, true);
}

export function runRowAction(action: RowActionId, databaseId: number, { node }: DatabaseRow) {
  const { duplicateRow, trashRow } = useDatabaseStore.getState();
  if (action === "open") return openNode(node, false);
  if (action === "open-beside") return openNode(node, true);
  if (action === "duplicate") return void duplicateRow(databaseId, node.id);
  if (action === "copy-link") return void copyLink(node);
  void trashRow(databaseId, node.id);
}
