import { HugeiconsIcon } from "@hugeicons/react";
import { Delete02Icon } from "@hugeicons/core-free-icons";
import { useState } from "react";
import { CenterDialog, DialogEmpty, DialogList } from "../../components/center-dialog";
import { useTreeStore } from "../../stores/tree-store";
import { filterTrash } from "./model/filter-trash";
import { fromLabel } from "./model/from-label";
import { TrashFooter } from "./trash-footer";
import { TrashRow } from "./trash-row";
import { useEscapeWithLostFocus } from "./use-escape-with-lost-focus";
import { useTrash } from "./use-trash";

export function TrashDialog({ onClose }: { onClose: () => void }) {
  const { items, restore, deleteForever, emptyTrash } = useTrash();
  const treeNodes = useTreeStore((state) => state.nodes);
  const [query, setQuery] = useState("");
  useEscapeWithLostFocus(onClose);

  const visible = filterTrash(items ?? [], query);
  const known = [...treeNodes, ...(items ?? [])];
  const emptyTitle = items?.length === 0 ? "Trash is empty" : "Nothing matches your search";

  return (
    <CenterDialog
      open
      onClose={onClose}
      title="Trash"
      badge={items && items.length > 0 ? items.length : undefined}
      searchPlaceholder="Search trash"
      onSearch={setQuery}
      footer={<TrashFooter count={items?.length ?? 0} onEmpty={emptyTrash} />}
    >
      {items && visible.length === 0 ? (
        <DialogEmpty
          icon={<HugeiconsIcon icon={Delete02Icon} size={28} strokeWidth={1.4} />}
          title={emptyTitle}
          hint="Deleted items stay here for 30 days."
        />
      ) : (
        <DialogList>
          {visible.map((node) => (
            <TrashRow
              key={node.id}
              node={node}
              from={fromLabel(node, known)}
              onRestore={() => restore(node.id)}
              onDelete={() => deleteForever(node.id)}
            />
          ))}
        </DialogList>
      )}
    </CenterDialog>
  );
}
