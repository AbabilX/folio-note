import { useTreeStore } from "../../../stores/tree-store";
import { openNode } from "../../quick-switcher/open-node";

export function openMentionedPage(pageId: number, beside: boolean): boolean {
  const page = useTreeStore
    .getState()
    .nodes.find((node) => node.id === pageId && node.kind === "page" && node.trashed_at === null);
  if (!page) return false;
  openNode(page, beside);
  return true;
}
