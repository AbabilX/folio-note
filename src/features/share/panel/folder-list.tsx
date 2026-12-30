import type { TreeNode } from "../../../lib/types";
import { TreeNodeIcon } from "../../sidebar/tree-row/tree-node-icon";

/** A folder that fits has 5. One that does not may have a thousand. */
const ROWS_SHOWN = 10;

export function FolderList({ items }: { items: TreeNode[] }) {
  if (items.length === 0) return null;
  const more = items.length - ROWS_SHOWN;

  return (
    <ul className="share-items" aria-label="In this folder">
      {items.slice(0, ROWS_SHOWN).map((item) => (
        <li className="share-item" key={item.id}>
          <TreeNodeIcon node={item} size={15} />
          <span className="share-item-title">{item.title || "Untitled"}</span>
        </li>
      ))}
      {more > 0 && <li className="share-item-more">and {more} more</li>}
    </ul>
  );
}
