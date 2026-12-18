import { HugeiconsIcon } from "@hugeicons/react";
import { MoreHorizontalIcon } from "@hugeicons/core-free-icons";
import type { Editor } from "@tiptap/react";
import { useState } from "react";
import type { TreeNode } from "../../../lib/types";
import { PageMenu, type MenuPoint } from "../../page-menu";

const MENU_WIDTH = 264;

export function PageMenuButton({ node, editor }: { node: TreeNode; editor: Editor }) {
  const [menuAt, setMenuAt] = useState<MenuPoint | null>(null);

  return (
    <>
      <button
        className="page-action page-action-icon"
        title="More"
        onMouseDown={(event) => event.stopPropagation()}
        onClick={(event) => {
          const box = event.currentTarget.getBoundingClientRect();
          setMenuAt(menuAt ? null : { x: box.right - MENU_WIDTH, y: box.bottom + 4 });
        }}
      >
        <HugeiconsIcon icon={MoreHorizontalIcon} size={16} strokeWidth={2} />
      </button>
      {menuAt && <PageMenu node={node} at={menuAt} editor={editor} variant="header" onClose={() => setMenuAt(null)} />}
    </>
  );
}
