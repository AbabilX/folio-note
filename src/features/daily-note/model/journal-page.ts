import type { TreeNode } from "../../../lib/types";
import { isDateTitle } from "./local-clock";

export const JOURNAL_FOLDER = "Journal";

export function journalDate(nodes: TreeNode[], page: TreeNode): string | null {
  if (page.kind !== "page" || !isDateTitle(page.title)) return null;
  const parent = nodes.find((node) => node.id === page.parent_id);
  const inJournal = parent?.kind === "folder" && parent.title === JOURNAL_FOLDER && parent.parent_id === null;
  return inJournal ? page.title : null;
}
