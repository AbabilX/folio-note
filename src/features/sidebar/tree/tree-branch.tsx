import { useTreeStore } from "../../../stores/tree-store";
import { TreeRow } from "../tree-row/tree-row";
import type { TreeItem } from "./build-tree";

interface TreeBranchProps {
  items: TreeItem[];
  depth: number;
  visible: Set<number> | null;
}

export function TreeBranch({ items, depth, visible }: TreeBranchProps) {
  const openFolders = useTreeStore((state) => state.openFolders);
  const shown = visible === null ? items : items.filter((item) => visible.has(item.node.id));

  return (
    <>
      {shown.map((item) => {
        const hasChildren = item.children.length > 0;
        const isOpen = hasChildren && (visible !== null || openFolders.includes(item.node.id));
        return (
          <div key={item.node.id} role="treeitem" aria-expanded={hasChildren ? isOpen : undefined}>
            <TreeRow node={item.node} depth={depth} hasChildren={hasChildren} isOpen={isOpen} />
            {isOpen && <TreeBranch items={item.children} depth={depth + 1} visible={visible} />}
          </div>
        );
      })}
    </>
  );
}
