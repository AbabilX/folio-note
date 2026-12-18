import { HugeiconsIcon } from "@hugeicons/react";
import { File01Icon, Note01Icon } from "@hugeicons/core-free-icons";
import type { TreeNode } from "../../../lib/types";

interface PagePickerProps {
  pages: TreeNode[];
  activeIndex: number;
  choose: (node: TreeNode) => void;
}

export function PagePicker({ pages, activeIndex, choose }: PagePickerProps) {
  return (
    <div className="ap-popover ap-mentions" role="listbox">
      {pages.length === 0 && <div className="ap-threads-empty">No page with that name</div>}
      {pages.map((node, index) => (
        <button
          key={node.id}
          role="option"
          aria-selected={index === activeIndex}
          className={`ap-mention${index === activeIndex ? " ap-mention-on" : ""}`}
          onMouseDown={(event) => {
            event.preventDefault();
            choose(node);
          }}
        >
          <HugeiconsIcon icon={node.kind === "file" ? File01Icon : Note01Icon} size={14} strokeWidth={1.7} />
          <span>{node.title || "Untitled"}</span>
        </button>
      ))}
    </div>
  );
}
