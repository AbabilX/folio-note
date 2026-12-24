import type { TreeNode } from "../../../lib/types";
import { runAction } from "../../page-menu/actions/run-action";
import type { MenuAction } from "../../page-menu/model/menu-items";
import { mainPageEditor } from "./main-page-editor";
import type { PaletteCommand } from "./palette-command";

function pageCommand(page: TreeNode, action: MenuAction, label: string): PaletteCommand {
  return { id: action, label, group: "Page", run: () => runAction(action, page, { editor: mainPageEditor() }) };
}

export function pageCommands(page: TreeNode | null): PaletteCommand[] {
  if (!page) return [];
  return [
    pageCommand(page, "export-md", "Export page as Markdown"),
    pageCommand(page, "export-docx", "Export page as Word"),
    pageCommand(page, "export-pdf", "Export page as PDF"),
    pageCommand(page, "lock", page.locked ? "Unlock page" : "Lock page"),
    pageCommand(page, "history", "Page history"),
  ];
}
