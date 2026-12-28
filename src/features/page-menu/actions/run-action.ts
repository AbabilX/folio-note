import type { Editor } from "@tiptap/react";
import type { TreeNode } from "../../../lib/types";
import { useTreeStore } from "../../../stores/tree-store";
import { useHistoryStore } from "../history/history-store";
import type { MenuAction } from "../model/menu-items";
import { useMoveStore } from "../move-picker/move-store";
import { exportPage } from "../../export";
import { turnIntoDatabase } from "../../new-item/create-database";
import { useShareStore } from "../../share";
import { useTemplatesStore } from "../../templates";
import { copyContents, copyForAi, copyLink } from "./copy-actions";
import { focusOpenPageTitle } from "./focus-title";
import { changeLayout, toggleLock } from "./layout-actions";
import { openBeside, openFull, sendToAgent } from "./open-actions";
import { openPageWindow } from "./open-window";

export interface ActionContext {
  renameInRow?: () => void;
  editor?: Editor;
}

const LAYOUT_ACTIONS: MenuAction[] = ["font-default", "font-serif", "font-mono", "small-text", "full-width"];

function startRename(node: TreeNode, renameInRow?: () => void) {
  const tree = useTreeStore.getState();
  if (renameInRow) return renameInRow();
  if (tree.selectedId === node.id && focusOpenPageTitle()) return;
  tree.setRenaming(node.id);
}

export function runAction(action: MenuAction, node: TreeNode, context: ActionContext = {}) {
  const tree = useTreeStore.getState();
  if (LAYOUT_ACTIONS.includes(action)) return changeLayout(node, action);
  if (action === "favorite" || action === "unfavorite") return tree.setFavorite(node.id, action === "favorite");
  if (action === "share") return useShareStore.getState().open(node);
  if (action === "copy-link") return copyLink(node);
  if (action === "copy-contents") return copyContents(node, context.editor);
  if (action === "copy-for-ai") return copyForAi(node, context.editor);
  if (action === "export-md") return exportPage("md", node.title, context.editor, node.id);
  if (action === "export-docx") return exportPage("docx", node.title, context.editor, node.id);
  if (action === "export-pdf") return exportPage("pdf", node.title, context.editor, node.id);
  if (action === "duplicate") return tree.duplicate(node.id);
  if (action === "rename") return startRename(node, context.renameInRow);
  if (action === "move") return useMoveStore.getState().open(node.id);
  if (action === "history") return useHistoryStore.getState().open(node.id);
  if (action === "lock") return toggleLock(node);
  if (action === "template") return useTemplatesStore.getState().toggle(node);
  if (action === "make-database") return turnIntoDatabase(node);
  if (action === "trash") return tree.trash(node.id);
  if (action === "send-to-agent") return sendToAgent(node);
  if (action === "open-tab" || action === "open-side") return openBeside(node);
  if (action === "open-window") return openPageWindow(node);
  if (action === "open-full") return openFull(node);
}
