import type { TreeNode } from "../../../lib/types";
import { statsLabel } from "../model/page-stats";
import { exactTime, lastEditedLabel } from "../model/relative-time";
import { usePageStats } from "./use-page-stats";

export function MenuFooter({ node }: { node: TreeNode }) {
  const stats = usePageStats(node.kind === "page" ? node.id : null);

  return (
    <div className="pm-footer">
      <div title={lastEditedLabel(node.updated_at, Date.now())}>Last edited {exactTime(node.updated_at)}</div>
      {stats && <div>{statsLabel(stats.words, stats.characters)}</div>}
    </div>
  );
}
