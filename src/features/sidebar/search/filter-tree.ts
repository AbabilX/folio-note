import type { TreeNode } from "../../../lib/types";

export function visibleIds(nodes: TreeNode[], query: string, textMatchIds: number[] = []): Set<number> | null {
  const needle = query.trim().toLocaleLowerCase();
  if (!needle) return null;

  const byId = new Map(nodes.map((node) => [node.id, node]));
  const visible = new Set<number>();
  const foundByText = new Set(textMatchIds);

  for (const node of nodes) {
    if (!node.title.toLocaleLowerCase().includes(needle) && !foundByText.has(node.id)) continue;
    let current: TreeNode | undefined = node;
    while (current && !visible.has(current.id)) {
      visible.add(current.id);
      current = current.parent_id === null ? undefined : byId.get(current.parent_id);
    }
  }
  return visible;
}
