import type { MouseEvent } from "react";
import type { Backlink } from "../../../lib/types";
import { openMapNode } from "../../file-map/open-map-node";
import { TreeNodeIcon } from "../../sidebar/tree-row/tree-node-icon";

const MIDDLE_BUTTON = 1;

function open(item: Backlink, beside: boolean) {
  void openMapNode(item.node, beside);
}

export function BacklinkRow({ item }: { item: Backlink }) {
  const onClick = (event: MouseEvent) => open(item, event.metaKey || event.ctrlKey);
  const onAuxClick = (event: MouseEvent) => {
    if (event.button !== MIDDLE_BUTTON) return;
    event.preventDefault();
    open(item, true);
  };

  return (
    <button type="button" className="backlink-row" data-preview-page-id={item.node.id} onClick={onClick} onAuxClick={onAuxClick}>
      <span className="backlink-icon">
        <TreeNodeIcon node={item.node} size={16} strokeWidth={1.6} emojiClassName="" />
      </span>
      <span className="backlink-text">
        <span className="backlink-title">{item.node.title || "Untitled"}</span>
        {item.snippet && <span className="backlink-snippet">{item.snippet}</span>}
      </span>
    </button>
  );
}
